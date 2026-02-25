from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from groq import Groq
from huggingface_hub import InferenceClient
from dotenv import load_dotenv
import os
import base64
from io import BytesIO
from database import create_users_table

from pydantic import BaseModel

from database import get_connection
load_dotenv()
app = FastAPI(title="BrandCraft Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://127.0.0.1:5500", "http://localhost:5500", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from pydantic import BaseModel
from database import get_connection

# ───────── SAVE USER AFTER FIREBASE LOGIN ─────────

class EmailUser(BaseModel):
    email: str

@app.post("/api/save-user")
def save_user(user: EmailUser):
    print("Saving user:", user.email)

    conn = get_connection()

    conn.execute(
        "INSERT OR IGNORE INTO users (email, is_verified) VALUES (?, 1)",
        (user.email,)
    )

    conn.commit()
    conn.close()

    return {"message": "User saved successfully"}


create_users_table()




groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))
hf_client = InferenceClient(token=os.getenv("HUGGINGFACE_API_TOKEN"))

chat_sessions = {}

class ChatMessage(BaseModel):
    text: str
    feature: str | None = None
    answers: dict | None = None
    session_id: str | None = None

@app.post("/api/chat")
async def chat(msg: ChatMessage):
    print("→ Received:", msg.dict())

    if not msg.text.strip():
        raise HTTPException(400, "Message cannot be empty")

    session_id = msg.session_id or "default"
    if session_id not in chat_sessions:
        chat_sessions[session_id] = []

    system_prompt = "You are BrandCraft AI — a helpful, creative brand & content assistant. Be detailed, fun, and professional."

    if msg.feature and msg.answers:
        user_content = f"""
Feature: {msg.feature.replace('-', ' ').title()}
User answers:
{chr(10).join([f"- {k}: {v}" for k,v in msg.answers.items()])}

Generate premium, creative output with multiple options where appropriate.
Use nice markdown formatting.
"""
    else:
        user_content = msg.text

    chat_sessions[session_id].append({"role": "user", "content": user_content})

    reply = ""
    image_urls = []

    try:
        # LOGO (unchanged)
        if msg.feature == "logo":
            answers = msg.answers or {}
            brand_name = answers.get('q1', 'Your Brand')
            style = answers.get('q2', 'modern minimalist')
            colors = answers.get('q3', 'vibrant brand colors')
            symbols = answers.get('q4', 'none')
            about = answers.get('q5', 'creative lifestyle brand')
            background = answers.get('q6', 'transparent')

            logo_prompt = f"""
Create a stunning, professional logo for '{brand_name}'.
Focus: {about}. Style: {style}, colors: {colors}.
Include: {symbols}. Readable elegant typography.
Background: {background}. Vector, clean, sharp, premium, no artifacts.
"""

            image_urls = []
            for i in range(2):
                try:
                    image = hf_client.text_to_image(
                        model="black-forest-labs/FLUX.1-schnell",
                        prompt=logo_prompt + f" Variation {i+1}",
                        num_inference_steps=6,
                        guidance_scale=3.5,
                        width=1024,
                        height=1024
                    )
                    buffered = BytesIO()
                    image.save(buffered, format="PNG")
                    img_str = base64.b64encode(buffered.getvalue()).decode('utf-8')
                    image_urls.append(f"data:image/png;base64,{img_str}")
                except Exception as e:
                    print(f"Logo error: {e}")

            reply = f"✨ Here are **2 premium logo concepts** for **{brand_name}**!\n\nPrompt: {logo_prompt}"

        # THUMBNAILS (unchanged)
        elif msg.feature == "thumbnails" and msg.answers:
            answers = msg.answers or {}
            topic = answers.get('q1', 'awesome video')
            emotion = answers.get('q2', 'excited')
            big_text_raw = answers.get('q3', topic)
            colors = answers.get('q4', 'vibrant')
            style = answers.get('q5', 'cartoon')

            generic_phrases = ["title", "question", "number", "text", "big text", ""]
            if big_text_raw.lower().strip() in generic_phrases or len(big_text_raw.strip()) < 5:
                title_prompt = f"""
Generate 1 short, catchy, click-worthy YouTube title (3-8 words max) for this video:
Topic: {topic}
Emotion/vibe: {emotion}

Make it engaging, curiosity-inducing, and perfect as big text on a thumbnail.
Just output the title, nothing else.
"""
                title_completion = groq_client.chat.completions.create(
                    model="llama-3.3-70b-versatile",
                    messages=[{"role": "system", "content": "You are a YouTube title expert."}, {"role": "user", "content": title_prompt}],
                    temperature=0.7,
                    max_tokens=30,
                )
                big_text = title_completion.choices[0].message.content.strip().strip('"')
                print(f"→ Generated smart title: {big_text}")
            else:
                big_text = big_text_raw
                print(f"→ Using user-provided title: {big_text}")

            thumbnail_prompt = f"""
Create a highly engaging YouTube thumbnail (1280x720) for this video:
Topic / title: {topic}
Desired emotion: {emotion}
Big prominent text: "{big_text}"
Color scheme: {colors}
Style: {style}

Make it visually striking, professional, high detail, clean edges, no artifacts.
Integrate the big text "{big_text}" naturally and boldly into the composition.
Use vibrant/thematic colors, centered focus, click-worthy and relevant design.
"""

            image_urls = []
            try:
                print(f"→ Generating thumbnail for topic '{topic}' with title '{big_text}' | prompt: {thumbnail_prompt[:150]}...")
                image = hf_client.text_to_image(
                    model="black-forest-labs/FLUX.1-schnell",
                    prompt=thumbnail_prompt,
                    num_inference_steps=8,
                    guidance_scale=3.5,
                    width=1280,
                    height=720
                )
                buffered = BytesIO()
                image.save(buffered, format="PNG")
                img_str = base64.b64encode(buffered.getvalue()).decode('utf-8')
                image_urls.append(f"data:image/png;base64,{img_str}")
            except Exception as e:
                print(f"Thumbnail generation failed: {e}")
                reply = "Sorry — thumbnail generation failed. Try again!"

            reply = f"✨ Here is your **YouTube thumbnail** for **{topic}**!\n\nBig text used: **{big_text}**\n\n**Prompt used:**\n{thumbnail_prompt}\n\nRight-click to save!\n\nWant another? Type 'another thumbnail' or 'variation' for a new one."

        # ── SOCIAL CAPTIONS – NOW USES BRAND + THEME/PRODUCT STRONGLY ───────
        elif msg.feature == "social-captions" and msg.answers:
            answers = msg.answers or {}

            platform = answers.get('q1', 'unspecified').lower()
            brand = answers.get('q2', 'Brand').strip()
            category = answers.get('q3', 'general').strip().lower()  # burgers, fashion, etc.
            goal = answers.get('q4', 'promotion').strip()
            tone = answers.get('q5', 'fun').strip().lower()
            platforms = answers.get('q6', 'Instagram').strip()
            length = answers.get('q7', 'short').strip().lower()

            num_captions = 5 if length == 'short' else 7 if length == 'medium' else 3

            caption_prompt = f"""
You are an expert social media caption writer for brands in the {category} space.

Generate exactly {num_captions} short, engaging captions for {platforms}.

Brand name: {brand}
Main theme/product: {category} (EVERY caption MUST be centered around {category} products/services)
Goal: {goal}
Tone: {tone} (make it very {tone}, bold, confident, and fun)
Platform: {platforms}

Rules:
- All captions MUST be directly related to {brand} and {category} (e.g. burgers for McDonald's, clothes for Vogue)
- Keep captions short and punchy (ideal for Instagram/TikTok)
- Include strong call-to-action (shop now, tag a friend, link in bio, DM us...)
- Use relevant emojis based on {category} and tone
- Add 5-8 targeted hashtags at the end
- Output ONLY the numbered list of captions. No intro, no explanation, no extra text.
"""

            completion = groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "system", "content": "You are a creative, on-brand social media caption expert."},
                          {"role": "user", "content": caption_prompt}],
                temperature=0.9,
                max_tokens=500,
            )
            reply = completion.choices[0].message.content.strip()

            reply += "\n\nWhich one do you like best? Or type 'more' for additional captions!"
        # ── CONTENT WRITING ───────────────────────────────────────
        elif msg.feature == "content-writing" and msg.answers:
            answers = msg.answers or {}

            content_type = answers.get("q1", "blog post")
            topic = answers.get("q2", "General topic")
            audience = answers.get("q3", "general audience")
            tone = answers.get("q4", "professional")
            length = answers.get("q5", "600 words")
            keywords = answers.get("q6", "")

            content_prompt = f"""
You are an expert professional content writer.

Write a high-quality {content_type} on the topic:
"{topic}"

Target audience: {audience}
Tone: {tone}
Length requirement: {length}

SEO keywords to naturally include:
{keywords}

Make it:
- Well structured with headings and subheadings
- Engaging and easy to read
- Professionally formatted
- Valuable and informative
- Clear and persuasive where needed

Only output the final content.
"""

            completion = groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": "You are a professional marketing content writer."},
                    {"role": "user", "content": content_prompt}
                ],
                temperature=0.8,
                max_tokens=1500,
            )

            reply = completion.choices[0].message.content.strip()

        # NORMAL TEXT
        else:
            completion = groq_client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[{"role": "system", "content": system_prompt}] + chat_sessions[session_id],
                temperature=0.75,
                max_tokens=1200,
            )
            reply = completion.choices[0].message.content.strip()

        chat_sessions[session_id].append({"role": "assistant", "content": reply})

        return {"reply": reply, "image_urls": image_urls, "done": bool(msg.answers)}

    except Exception as e:
        print("Backend error:", str(e))
        raise HTTPException(500, f"Error: {str(e)}")