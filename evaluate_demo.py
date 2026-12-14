from qa_engine import build_knowledge_base, evaluate

with open("sample_document.txt", encoding="utf-8") as f:
    document_text = f.read()

test_cases = [
    {"question": "What is the course title?", "expected": "Artificial Intelligence"},
    {"question": "What is the course code?", "expected": "AID201A"},
    {"question": "How many maximum marks are there?", "expected": "15"},
    {"question": "When is the submission date?", "expected": "20th November 2026"},
    {"question": "How many pages can the report contain?", "expected": "6 pages"},
    {"question": "Which techniques are suitable?", "expected": "knowledge representation"},
    {"question": "What must students submit?", "expected": "code, documentation"},
]

kb = build_knowledge_base(document_text)
result = evaluate(kb, test_cases)
print(f"Correct: {result['correct']}/{result['total']}")
print(f"Accuracy: {result['accuracy']:.2f}%")
for row in result["rows"]:
    print(("PASS" if row["pass"] else "FAIL"), "-", row["question"])
    print("Expected phrase:", row["expected_phrase"])
    print("Returned:", row["predicted_answer"])
