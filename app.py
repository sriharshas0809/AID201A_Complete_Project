import streamlit as st
from pathlib import Path
from qa_engine import build_knowledge_base, answer_question, evaluate

st.set_page_config(page_title="Document QA System", page_icon="📘", layout="wide")
st.title("📘 AI-Based Document Question Answering System")
st.caption("Knowledge representation • Keyword search • Rule-based reasoning")
st.info("This educational prototype does not use NLP, embeddings, large language models, or RAG.")

def read_upload(uploaded):
    suffix = Path(uploaded.name).suffix.lower()
    data = uploaded.getvalue()
    if suffix == ".txt":
        return data.decode("utf-8", errors="ignore")
    if suffix == ".pdf":
        try:
            from pypdf import PdfReader
            import io
            reader = PdfReader(io.BytesIO(data))
            return "\n".join(page.extract_text() or "" for page in reader.pages)
        except Exception as exc:
            st.error(f"Could not read PDF: {exc}")
            return ""
    if suffix == ".docx":
        try:
            from docx import Document
            import io
            doc = Document(io.BytesIO(data))
            return "\n".join(p.text for p in doc.paragraphs)
        except Exception as exc:
            st.error(f"Could not read DOCX: {exc}")
            return ""
    st.error("Unsupported format. Please upload PDF, DOCX, or TXT.")
    return ""

uploaded = st.file_uploader("Upload a document", type=["pdf", "docx", "txt"])
if uploaded:
    text = read_upload(uploaded)
    if not text.strip():
        st.warning("No readable text was extracted. For scanned PDFs, OCR is not included in this version.")
    else:
        kb = build_knowledge_base(text)
        st.session_state["kb"] = kb
        st.session_state["source_name"] = uploaded.name
        st.success(f"Processed {uploaded.name}: {len(kb['sentences'])} sentence records added to the Knowledge Base.")

if "kb" in st.session_state:
    kb = st.session_state["kb"]
    left, right = st.columns([2, 1])
    with left:
        st.subheader("Ask a question")
        question = st.text_input("Enter your question", placeholder="What is the submission deadline?")
        if st.button("Find Answer", type="primary"):
            result = answer_question(question, kb)
            st.session_state["last_result"] = result
        if "last_result" in st.session_state:
            result = st.session_state["last_result"]
            st.markdown("### Answer")
            st.write(result["answer"])
            st.caption(f"Method: {result['method']} | Match score: {result['confidence']:.3f}")
            if result["evidence"]:
                st.markdown("### Supporting evidence")
                for item in result["evidence"]:
                    st.write(f"Sentence {item['sentence_id']} (score {item['score']:.3f}): {item['text']}")
    with right:
        st.subheader("Knowledge Base")
        st.metric("Sentence records", len(kb["facts"]))
        st.metric("Source characters", kb["source_characters"])
        with st.expander("View stored facts"):
            for fact in kb["facts"]:
                st.write(f"{fact['id']}. {fact['sentence']}")
else:
    st.write("Upload a document to construct the Knowledge Base and enable question answering.")

st.divider()
st.subheader("Built-in evaluation")
st.write("Upload the included sample_document.txt to test the example questions described in the project documentation.")
