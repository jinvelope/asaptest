from src.rag.rag_utils import search_similar
from src.llm.llm_connector import ask_gemini_with_context, summarize_history
from src.rasp.rasp import execute_control
from src.lang.language_utils import (
    match_control_command,
    is_question_form,
    is_farming_question
)

summary = ""

def print_debug_info(step: str, input_data: str, output_data: str) -> None:
    """디버깅 정보를 출력하는 헬퍼 함수"""
    print("\n" + "="*50)
    print(f"🔍 {step}")
    print(f"📥 입력: {input_data}")
    print(f"📤 출력: {output_data}")
    print("="*50 + "\n")

def chat(question: str) -> str:
    global summary
    
    # 1. 제어 명령어 매칭
    cmd = match_control_command(question)
    print_debug_info("1. 제어 명령어 매칭", question, str(cmd))
    print("질문 형식 인가? : ", is_question_form(question))
    if cmd and not is_question_form(question):
        control_result = execute_control(cmd)
        print_debug_info("2. 제어 명령 실행", cmd, control_result)
        return control_result

    # 2. 농사 관련 질문인지 확인
    is_farming = is_farming_question(question)
    print_debug_info("2. 농사 관련 질문 확인", question, str(is_farming))
    
    if not is_farming:
        return "농사 관련 질문만 가능합니다."

    # 3. RAG 문맥 검색
    rag_context =  "\n\n".join(search_similar(question, n_results=3))
    print_debug_info("3. RAG 문맥 검색", question, f"검색된 문서: {rag_context}")
    
    # 4. 문맥 구성
    context = summary + "\n\n" + rag_context if summary else rag_context
    print_debug_info("4. 문맥 구성", "summary + rag_context", f"문맥 길이: {len(context)} 문자")
    
    # 5. LLM 응답 생성
    answer = ask_gemini_with_context(question, context)
    print_debug_info("5. LLM 응답 생성", question, answer[:100] + "..." if len(answer) > 100 else answer)
    
    # 6. 대화 이력 요약
    summary = summarize_history([(question, answer), ("이전 요약", summary)])
    print_debug_info("6. 대화 이력 요약", "현재 대화", summary[:100] + "..." if len(summary) > 100 else summary)
    
    return None #answer



