# db/vector_db_connector.py
from chromadb import HttpClient

def get_collection(name="farming_docs"):
    chroma_client = HttpClient(host="localhost", port=8000)
    return chroma_client.get_or_create_collection(name)