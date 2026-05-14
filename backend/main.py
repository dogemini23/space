from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import sqlite3
import os
from google import genai
from dotenv import load_dotenv

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_NAME = "board.db"

def init_db():
    conn = sqlite3.connect(DB_NAME)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            author TEXT NOT NULL,
            password TEXT NOT NULL,
            ip_address TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    """)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS comments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            post_id INTEGER NOT NULL,
            author TEXT NOT NULL,
            password TEXT NOT NULL,
            content TEXT NOT NULL,
            ip_address TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(post_id) REFERENCES posts(id) ON DELETE CASCADE
        )
    """)
    conn.commit()
    conn.close()

init_db()

def get_db():
    conn = sqlite3.connect(DB_NAME)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
    finally:
        conn.close()

class PostCreate(BaseModel):
    title: str
    content: str
    author: Optional[str] = None
    password: str

class PostResponse(BaseModel):
    id: int
    title: str
    content: str
    author: str
    created_at: str

class PostListResponse(BaseModel):
    id: int
    title: str
    author: str
    created_at: str

class PasswordCheck(BaseModel):
    password: str

class ChatRequest(BaseModel):
    message: str

@app.post("/chat")
async def chat(req: ChatRequest):
    response = client.models.generate_content(
        model="gemini-2.0-flash",
        contents=req.message
    )
    return {"reply": response.text}

@app.get("/posts", response_model=List[PostListResponse])
def get_posts(db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT id, title, author, created_at FROM posts ORDER BY id DESC")
    rows = cursor.fetchall()
    return [dict(row) for row in rows]

@app.post("/posts", response_model=PostResponse)
def create_post(post: PostCreate, request: Request, db: sqlite3.Connection = Depends(get_db)):
    if not post.password or len(post.password) < 4:
         raise HTTPException(status_code=400, detail="비밀번호는 4자리 이상이어야 합니다.")
    
    author = post.author.strip() if post.author and post.author.strip() else "익명"
    ip_address = request.client.host if request.client else "unknown"
    
    cursor = db.cursor()
    cursor.execute(
        "INSERT INTO posts (title, content, author, password, ip_address) VALUES (?, ?, ?, ?, ?)",
        (post.title, post.content, author, post.password, ip_address)
    )
    db.commit()
    post_id = cursor.lastrowid
    
    cursor.execute("SELECT id, title, content, author, created_at FROM posts WHERE id = ?", (post_id,))
    row = cursor.fetchone()
    return dict(row)

@app.get("/posts/{post_id}", response_model=PostResponse)
def get_post(post_id: int, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT id, title, content, author, created_at FROM posts WHERE id = ?", (post_id,))
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="게시글을 찾을 수 없습니다.")
    return dict(row)

@app.delete("/posts/{post_id}")
def delete_post(post_id: int, payload: PasswordCheck, db: sqlite3.Connection = Depends(get_db)):
    cursor = db.cursor()
    cursor.execute("SELECT password FROM posts WHERE id = ?", (post_id,))
    row = cursor.fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="게시글을 찾을 수 없습니다.")
    
    if row["password"] != payload.password:
        raise HTTPException(status_code=403, detail="비밀번호가 일치하지 않습니다.")
    
    cursor.execute("DELETE FROM posts WHERE id = ?", (post_id,))
    db.commit()
    return {"message": "삭제되었습니다."}