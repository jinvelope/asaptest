import os
import google.generativeai as genai
from dotenv import load_dotenv
from typing import List
from db.vecter_db_connector import get_collection
collection = get_collection()

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if not GEMINI_API_KEY:
    raise ValueError("GEMINI_API_KEY가 없습니다.")
genai.configure(api_key=GEMINI_API_KEY)

embedding_model = genai.GenerativeModel('embedding-001')
def get_embedding(text: str) -> List[float]:
    """텍스트의 임베딩 벡터를 반환"""
    try:
        result = genai.embed_content(
            model="models/embedding-001",
            content=text,
            task_type="retrieval_document"
        )
        print(result["embedding"])
        return result["embedding"]
    except Exception as e:
        print(f"임베딩 생성 오류: {e}")
        return []

def search_similar(query: str, n_results: int = 3) -> list[str]:
    """쿼리를 벡터화하여 벡터 DB에서 유사한 문서를 검색합니다."""
    query_embedding = get_embedding(query)
    if not query_embedding:
        return []
    try:
        result = collection.query(
            query_embeddings=[query_embedding],
            n_results=n_results
        )
        print(result)
        print(result["documents"])
        return result["documents"][0]
    except Exception as e:
        print(f"벡터 DB 검색 오류: {e}")
        return []
