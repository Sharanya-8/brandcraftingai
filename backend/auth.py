import random
from database import get_connection

otp_store = {}

def generate_otp(phone):
    otp = str(random.randint(100000, 999999))
    otp_store[phone] = otp
    print("Generated OTP:", otp)  # For testing
    return otp

def verify_otp(phone, otp):
    if otp_store.get(phone) == otp:
        conn = get_connection()
        conn.execute("INSERT OR IGNORE INTO users (phone, is_verified) VALUES (?, 1)", (phone,))
        conn.commit()
        conn.close()
        return True
    return False
