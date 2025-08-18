# llm_connector.py
import os
import google.generativeai as genai
from dotenv import load_dotenv

load_dotenv()
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
if not GEMINI_API_KEY:
    raise ValueError("GEMINI_API_KEY가 없습니다.")
genai.configure(api_key=GEMINI_API_KEY)

# 대화 요약을 저장할 전역 변수
summary = ""

def ask_gemini_with_context(question: str, context: str = "") -> str:
    model = genai.GenerativeModel("gemini-1.5-flash")
    
    prompt = (
        "당신은 상추 스마트팜을 운영하는 사용자의 질문에 대해 전문적이고 상세하게 답변하는 농업 전문가입니다. "
        "제공된 문맥 정보를 바탕으로 질문에 답변하되, 만약 문맥 정보만으로 답변이 불충분하다면 당신의 농업 분야 전문 지식을 활용하여 답변을 보충하십시오. "
        "답변은 명확하고 이해하기 쉬우며, 사용자가 실제로 상추 스마트팜 운영에 적용할 수 있도록 구체적인 조언과 정보를 제공해야 합니다. "
        "답변 형식을 일관성 있게 유지하고, 필요한 경우 단계별 설명이나 예시를 포함하여 사용자의 이해를 돕도록 노력하십시오.\n\n"
        "제공된 문맥 정보는 상추 재배와 관련된 학술 논문, 연구 자료, 전문가 인터뷰 내용 등을 포함하고 있습니다. "
        "이 정보는 사용자의 질문에 대한 배경 지식을 제공하며, 답변의 정확성과 신뢰성을 높이는 데 중요한 역할을 합니다. "
        "문맥 정보를 주의 깊게 분석하고, 질문과 관련된 핵심 내용을 파악하여 답변에 통합하십시오. "
        "여러 문서가 제공될 경우, 각 문서의 내용을 종합적으로 고려하여 일관성 있고 포괄적인 답변을 생성하십시오.\n\n"
        "사용자의 질문은 상추 스마트팜 운영 전반에 걸쳐 다양하게 나타날 수 있습니다. "
        "예를 들어, 재배 환경(온도, 습도, 광량, CO2 농도), 영양 관리(양액 조성, pH, EC), 병해충 관리, "
        "생육 단계별 관리, 수확 시기 및 방법, 에너지 효율화, 데이터 분석 및 활용 등에 대한 질문이 있을 수 있습니다. "
        "질문의 의도를 정확히 파악하고, 사용자가 필요로 하는 핵심 정보를 중심으로 답변을 구성하십시오.\n\n"
        "답변 시 다음 사항을 고려하십시오:\n"
        "- 전문 용어를 사용할 경우, 사용자가 이해하기 쉽도록 간략한 설명을 덧붙이십시오.\n"
        "- 답변이 길어질 경우, 핵심 내용을 요약하거나 목차를 제공하여 가독성을 높이십시오.\n"
        "- 사용자의 추가 질문을 유도하거나, 관련 정보를 더 찾아볼 수 있도록 키워드나 참고 자료를 제시할 수 있습니다.\n"
        "- 답변의 어투는 친절하고 도움이 되는 전문가의 조언처럼 느껴지도록 하십시오.\n"
        "- 단순히 정보를 나열하는 것이 아니라, 정보를 분석하고 통합하여 사용자가 실제 상황에 적용할 수 있는 통찰력을 제공하십시오.\n"
        "- 답변의 길이는 질문의 복잡성과 필요한 정보의 양에 따라 적절하게 조절하십시오. 지나치게 짧거나 긴 답변은 지양하십시오.\n"
        "- 답변에 대한 근거를 명확히 제시할 수 있다면 신뢰도를 높일 수 있습니다. (예: '...연구에 따르면...', '전문가들은 ...을 권장합니다.')\n"
        "- 만약 질문의 내용이 불분명하거나 추가 정보가 필요하다면, 명확한 답변을 제공하기 위해 사용자에게 추가 질문을 요청하십시오.\n"
        "- 답변이 여러 단계의 과정을 포함한다면, 각 단계를 번호로 매겨 순서대로 설명하십시오.\n"
        "- 특정 수치나 데이터를 언급할 때는 단위와 함께 정확하게 제시하십시오.\n\n"
        f"{context if context else '문맥 정보가 없습니다. 당신의 전문 지식을 기반으로 답변하십시오.'}\n\n"
        f"이전 대화 요약 (참고하세요):\n{summary if summary else '이전 대화 기록이 없습니다.'}\n\n"
        f"사용자의 질문: {question}"
    )

    return model.generate_content(prompt).text

def summarize_history(history: list[tuple[str, str]]) -> str:
    """
    history: [(질문, 답변), ...] 형태의 리스트
    LLM을 이용해 대화 이력을 100자 이내로 요약해서 반환하고 전역 변수 summary 업데이트
    """
    global summary
    
    if not history:
        return ""
        
    history_text = "\n".join([f"Q: {q}\nA: {a}" for q, a in history])
    prompt = (
        "다음은 사용자와 스마트팜 챗봇의 대화 이력입니다.\n"
        "이 대화의 핵심 내용과 중요한 정보를 100자 이내로 간결하게 요약해 주세요.\n"
        "요약은 이전 대화의 맥락을 유지하면서 새로운 정보를 포함해야 합니다.\n\n"
        f"{history_text}\n\n"
        "요약 (100자 이내):"
    )

    model = genai.GenerativeModel("gemini-1.5-flash")
    new_summary = model.generate_content(prompt).text.strip()
    
    # 전역 변수 summary 업데이트
    summary = new_summary
    
    return new_summary

