import os
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()
key = os.getenv('GROQ_API_KEY').strip()
client = OpenAI(
    base_url="https://api.groq.com/openai/v1",
    api_key=key
)

try:
    models = client.models.list()
    for m in models.data:
        print(f"Model ID: {m.id}")
except Exception as e:
    print("FAILED TO LIST MODELS:", e)
