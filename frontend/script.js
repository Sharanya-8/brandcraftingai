document.addEventListener('DOMContentLoaded', () => {
  const input = document.getElementById('idea-input');
  const sendBtn = document.getElementById('send-btn');
  const chatMessages = document.getElementById('chat-messages');
  const newChatBtn = document.getElementById('new-chat-btn');
  const chatItems = document.querySelectorAll('.chat-item');
  const featureButtons = document.querySelectorAll('.feature-btn');
function logout() {
  firebase.auth().signOut();
  localStorage.removeItem("brandcraft_user");
  window.location.href = "login.html";
}

  // ── State ───────────────────────────────────────────────────────────
  let currentFeature = null;
  let currentQuestionIndex = 0;
  let userAnswers = {};           // { feature: { q1: "answer", q2: "answer", ... } }

  // ── Default welcome ─────────────────────────────────────────────────
  const defaultMessage = `
    <div class="flex items-start gap-4">
      <div class="w-10 h-10 rounded-full bg-brand-purple flex items-center justify-center text-white flex-shrink-0">
        <i class="fa-solid fa-robot text-lg"></i>
      </div>
      <div class="bg-gray-100 rounded-2xl rounded-tl-none px-5 py-4 max-w-[85%]">
        <p>Hi 👋 I'm your Brand assistant.<br>Choose a feature on the right or tell me about your idea (e.g., "Eco-friendly fitness app for women" or "Minecraft gaming tutorial").</p>
      </div>
    </div>
  `;

  chatMessages.innerHTML = defaultMessage;

  // ── New Chat resets everything ──────────────────────────────────────
  newChatBtn.addEventListener('click', () => {
    chatItems.forEach(i => i.classList.remove('active'));
    currentFeature = null;
    currentQuestionIndex = 0;
    userAnswers = {};
    chatMessages.innerHTML = defaultMessage;
    input.value = '';
    input.placeholder = "Describe your brand / video idea...";
    input.focus();
  });

  // ── Chat history placeholder ────────────────────────────────────────
  chatItems.forEach(item => {
    item.addEventListener('click', () => {
      chatItems.forEach(i => i.classList.remove('active'));
      item.classList.add('active');
      chatMessages.innerHTML = `
        <div class="flex items-start gap-4">
          <div class="w-10 h-10 rounded-full bg-brand-purple flex items-center justify-center text-white">
            <i class="fa-solid fa-robot"></i>
          </div>
          <div class="bg-gray-100 rounded-2xl rounded-tl-none px-5 py-4 max-w-[85%]">
            <p>Resuming chat: ${item.querySelector('.font-medium').textContent}...</p>
          </div>
        </div>
      `;
      currentFeature = null;
      currentQuestionIndex = 0;
      userAnswers = {};
    });
  });

  // ── Feature selection starts the guided flow ────────────────────────
  featureButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      featureButtons.forEach(b => b.classList.remove('highlight'));
      btn.classList.add('highlight');

      currentFeature = btn.dataset.feature;
      currentQuestionIndex = 0;
      userAnswers[currentFeature] = {};

      askNextQuestion();
    });
  });

  // ── Ask next question ───────────────────────────────────────────────
  function askNextQuestion() {
    if (!currentFeature) return;

    const questions = getQuestionsForFeature(currentFeature);

    if (currentQuestionIndex >= questions.length) {
      finishFeatureFlow();
      return;
    }

    const question = questions[currentQuestionIndex];
    const previousAnswers = formatPreviousAnswers();

    chatMessages.innerHTML += `
      <div class="flex items-start gap-4">
        <div class="w-10 h-10 rounded-full bg-brand-purple flex items-center justify-center text-white flex-shrink-0">
          <i class="fa-solid fa-robot text-lg"></i>
        </div>
        <div class="bg-gray-100 rounded-2xl rounded-tl-none px-5 py-4 max-w-[85%]">
          <p>${previousAnswers ? previousAnswers + '<br><br>' : ''}${question}</p>
        </div>
      </div>
    `;

    chatMessages.scrollTop = chatMessages.scrollHeight;
    input.focus();
    input.placeholder = "Answer here...";
  }

  // ── Format previous answers ─────────────────────────────────────────
  function formatPreviousAnswers() {
    if (!userAnswers[currentFeature] || Object.keys(userAnswers[currentFeature]).length === 0) return '';

    let summary = "So far you've said:<br>";
    Object.entries(userAnswers[currentFeature]).forEach(([q, a], i) => {
      summary += `${i + 1}. ${a}<br>`;
    });
    return summary;
  }

  // ── Define questions per feature ────────────────────────────────────
  function getQuestionsForFeature(feature) {
    const q = {
      'brand-name': [
        "Which sector or industry best describes your brand? (e.g. fitness, gaming, fashion, tech, food...)",
        "Who is your main target audience? (age, gender, interests, location...)",
        "What feeling or personality should the name give? (modern, fun, luxury, trustworthy, edgy, cozy...)",
        "Are there any themes you definitely want included?",
        "Are there any words, letters or styles you want to avoid?",
      ],
      'tagline': [
        "What is your brand name?",
        "What is the main benefit or promise your brand delivers?",
        "Short & punchy (3–6 words) or a bit longer?",
        "Preferred tone? (inspirational, funny, bold, warm, professional...)",
        "Any keywords or phrases you want to include?",
        "Do you have an existing tagline you're trying to improve?"
      ],
      'logo': [
        "What is your brand name?",
        "What style do you prefer? (minimal, bold, illustrative, vintage, geometric...)",
        "Favorite colors or palette?",
        "Any symbols/icons that represent your idea? (leaf, camera, rocket, book, clothes hanger...)",
        "What is your brand about? (e.g. clothing, books, tech gadgets, coffee, fitness...)",
        "Preferred background color? (e.g. dark, light, transparent, black, white...)"
      ],
      'social-captions': [
        "Is this for a formal platform like LinkedIn or informal like Instagram/FB?",
        "", "", "", ""
      ],
      'content-writing': [
  "What type of content do you need? (blog, website page, product description, email, script...)",
  "What is the topic or title?",
  "Who is the target audience?",
  "Preferred tone? (professional, casual, persuasive, storytelling...)",
  "Approximate length? (short 300 words, medium 600, long 1000+)",
  "Any keywords for SEO?"
],
      'thumbnails': [
        "What is the video title or main topic?",
        "What emotion should the thumbnail create? (excited, curious, relaxed...)",
        "What text should appear big on the thumbnail? (title, number, question...)",
        "Preferred color scheme? (bright/neon, dark/moody, pastel, brand colors...)",
        "Style vibe? (clean, bold, cinematic, cartoon, retro...)",
      ],
      'full-brand': [
        "What is your business/channel/product in one sentence?",
        "Who is your ideal customer? (age, gender, lifestyle, problems...)",
        "What 3–5 core values or personality traits define your brand?",
        "Do you have any name, color or logo ideas already?",
        "Any brands you admire or want to be similar to?",
        "Where will this brand appear most? (app, YouTube, Instagram, website...)",
        "Any budget, timeline or must-have deliverables?"
      ]
    };

    return q[feature] || ["Tell me more about your idea..."];
  }

  // ── When all questions are answered ─────────────────────────────────
  function finishFeatureFlow() {
    const answers = userAnswers[currentFeature];

    chatMessages.innerHTML += `
      <div class="flex items-start gap-4">
        <div class="w-10 h-10 rounded-full bg-brand-purple flex items-center justify-center text-white flex-shrink-0">
          <i class="fa-solid fa-robot text-lg"></i>
        </div>
        <div class="bg-gray-100 rounded-2xl rounded-tl-none px-5 py-4 max-w-[85%]">
          <p>Thank you! Generating your ${currentFeature.replace('-', ' ')} now...</p>
        </div>
      </div>
    `;

    chatMessages.scrollTop = chatMessages.scrollHeight;

    fetch('http://127.0.0.1:8000/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'Generate final output based on answers',
        feature: currentFeature,
        answers: answers,
      })
    })
    .then(response => {
      if (!response.ok) throw new Error(`Backend error: ${response.status}`);
      return response.json();
    })
    .then(data => {
      let content = (data.reply || 'No text result received').replace(/\n/g, '<br>');

      // ── IMPROVED IMAGE DISPLAY BLOCK ─────────────────────────────────
      if (data.image_urls && data.image_urls.length > 0) {
        const isThumbnail = currentFeature === 'thumbnails' || /thumbnail/i.test(data.reply || '');
        const label = isThumbnail ? 'Generated thumbnail' : 'Generated logo concept';

        content += '<br><br><strong>' + label + (data.image_urls.length > 1 ? 's' : '') + ':</strong>';

        data.image_urls.forEach((url, i) => {
          content += `
            <br>
            <img src="${url}" alt="${label} ${i+1}" 
                 style="max-width:100%; margin:16px 0; border-radius:12px; box-shadow:0 6px 20px rgba(0,0,0,0.15);">
          `;
        });

        content += '<p style="margin-top:8px; font-size:0.875rem; color:#6b7280;">Generated with FLUX.1 • Right-click to save</p>';

        if (isThumbnail) {
          content += '<p style="margin-top:8px;">Want another? Type e.g. <strong>thumbnail 2</strong> or <strong>variation of 4</strong></p>';
        } else {
          content += '<p style="margin-top:8px;">Want more variations? Type <strong>another logo</strong> or <strong>alternative</strong></p>';
        }
      } else if (currentFeature === 'thumbnails') {
        // Helpful hint after text concepts are generated
        content += '<br><br><strong>Text concepts ready!</strong><br>Reply with e.g. <strong>thumbnail 1</strong>, <strong>number 3</strong> or <strong>generate 5</strong> to create the actual image.';
      }

      chatMessages.innerHTML += `
        <div class="flex items-start gap-4">
          <div class="w-10 h-10 rounded-full bg-brand-purple flex items-center justify-center text-white flex-shrink-0">
            <i class="fa-solid fa-robot text-lg"></i>
          </div>
          <div class="bg-gray-100 rounded-2xl rounded-tl-none px-5 py-4 max-w-[85%]">
            ${content}
          </div>
        </div>
      `;
      chatMessages.scrollTop = chatMessages.scrollHeight;

      // Reset guided flow
      currentFeature = null;
      currentQuestionIndex = 0;
      userAnswers = {};
      input.placeholder = "Describe your brand / video idea...";
    })
    .catch(err => {
      console.error('Fetch error:', err);
      chatMessages.innerHTML += `
        <div class="flex items-start gap-4">
          <div class="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center text-white">
            <i class="fa-solid fa-exclamation-triangle"></i>
          </div>
          <div class="bg-red-100 rounded-2xl rounded-tl-none px-5 py-4 max-w-[85%] text-red-800">
            <p>Error connecting to AI: ${err.message}<br>Check console and backend terminal.</p>
          </div>
        </div>
      `;
      chatMessages.scrollTop = chatMessages.scrollHeight;
    });
  }

  // ── Handle user sending message ────────────────────────────────────
  function handleSend() {
    const text = input.value.trim();
    if (!text) return;

    // Show user message
    chatMessages.innerHTML += `
      <div class="flex items-start gap-4 justify-end">
        <div class="bg-brand-purple text-white rounded-2xl rounded-tr-none px-5 py-4 max-w-[85%]">
          <p>${text}</p>
        </div>
        <div class="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-gray-700 flex-shrink-0">
          <i class="fa-solid fa-user"></i>
        </div>
      </div>
    `;

    input.value = '';
    chatMessages.scrollTop = chatMessages.scrollHeight;

    if (currentFeature) {
      // Guided mode: save answer & continue / finish
      const questions = getQuestionsForFeature(currentFeature);
      const qKey = `q${currentQuestionIndex + 1}`;
      userAnswers[currentFeature][qKey] = text;

      currentQuestionIndex++;

      setTimeout(() => {
        askNextQuestion();
      }, 600);
    } else {
      // Free chat: send directly to backend
      const payload = {
        text: text,
        feature: null,
        answers: null,
        session_id: 'free-' + Date.now()
      };

      fetch('http://127.0.0.1:8000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      .then(r => {
        if (!r.ok) throw new Error(`Backend error: ${r.status}`);
        return r.json();
      })
      .then(data => {
        let content = (data.reply || 'No reply received').replace(/\n/g, '<br>');

        // Also show images in free-chat mode (e.g. after typing "thumbnail 3")
        if (data.image_urls && data.image_urls.length > 0) {
          const isThumbnail = /thumbnail/i.test(data.reply || '');
          const label = isThumbnail ? 'Generated thumbnail' : 'Generated image';

          content += '<br><br><strong>' + label + (data.image_urls.length > 1 ? 's' : '') + ':</strong>';

          data.image_urls.forEach((url, i) => {
            content += `
              <br>
              <img src="${url}" alt="${label} ${i+1}" 
                   style="max-width:100%; margin:16px 0; border-radius:12px; box-shadow:0 6px 20px rgba(0,0,0,0.15);">
            `;
          });

          content += '<p style="margin-top:8px; font-size:0.875rem; color:#6b7280;">Generated with FLUX.1 • Right-click to save</p>';
        }

        chatMessages.innerHTML += `
          <div class="flex items-start gap-4">
            <div class="w-10 h-10 rounded-full bg-brand-purple flex items-center justify-center text-white flex-shrink-0">
              <i class="fa-solid fa-robot text-lg"></i>
            </div>
            <div class="bg-gray-100 rounded-2xl rounded-tl-none px-5 py-4 max-w-[85%]">
              ${content}
            </div>
          </div>
        `;
        chatMessages.scrollTop = chatMessages.scrollHeight;
      })
      .catch(err => {
        console.error(err);
        chatMessages.innerHTML += `
          <div class="flex items-start gap-4">
            <div class="w-10 h-10 rounded-full bg-red-500 flex items-center justify-center text-white">
              <i class="fa-solid fa-exclamation-triangle"></i>
            </div>
            <div class="bg-red-100 rounded-2xl rounded-tl-none px-5 py-4 max-w-[85%] text-red-800">
              <p>Error: ${err.message}</p>
            </div>
          </div>
        `;
        chatMessages.scrollTop = chatMessages.scrollHeight;
      });
    }
  }

  sendBtn.addEventListener('click', handleSend);
  input.addEventListener('keypress', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  });
});