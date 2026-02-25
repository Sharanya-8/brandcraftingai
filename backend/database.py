import sqlite3

def get_connection():
    conn = sqlite3.connect("brandcraft.db")
    conn.row_factory = sqlite3.Row
    return conn

def create_users_table():
    conn = get_connection()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE,
            is_verified INTEGER DEFAULT 0
        )
    """)
    conn.commit()
    conn.close()
