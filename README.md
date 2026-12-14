# AID201A – AI-Based Document Question Answering System

## Overview
A Python application that accepts PDF, DOCX, and TXT documents, builds a sentence-based Knowledge Base, and answers questions using weighted keyword matching and deterministic rules.

## Compliance with assignment restriction
This project does **not** use NLP libraries, pretrained language models, embeddings, vector databases, or Retrieval-Augmented Generation (RAG). Text handling uses Python string operations and regular expressions only. The reasoning process is explainable and evidence-backed.

## Installation
1. Install Python 3.9 or later.
2. Open a terminal in this folder.
3. Run: `pip install -r requirements.txt`
4. Run: `streamlit run app.py`
5. Open the local URL printed by Streamlit.
6. Upload `sample_document.txt` or your own PDF/DOCX/TXT file.

## Modules
- `app.py`: Streamlit user interface and document upload.
- `qa_engine.py`: sentence extraction, Knowledge Base construction, search, rules, and evaluation.
- `sample_document.txt`: demonstration input.
- `requirements.txt`: Python dependencies.

## Algorithm
1. Extract text from the uploaded document.
2. Split the text into sentence records using punctuation and line breaks.
3. Tokenize each sentence using lowercase conversion and regular expressions.
4. Store sentence ID, original sentence, unique tokens, and token count as a Knowledge Base record.
5. Process a question into query terms, excluding a small fixed list of common words and expanding selected aliases.
6. Score each sentence using weighted query-term coverage and precision.
7. Apply deterministic selection rules for date, numeric, and definition questions.
8. Return the best sentence with supporting evidence and a match score.
9. If no sentence meets the minimum threshold, return an explicit not-found response.

## Example questions
- What is the course title?
- What is the course code?
- How many maximum marks are there?
- When is the submission date?
- How many pages can the report contain?
- Which techniques are suitable?
- What must students submit?

## Limitations
- It works best with text-based documents; scanned PDFs need OCR, which is intentionally not included.
- It uses literal keyword matching and a small alias list, so paraphrased questions may not match.
- It returns source sentences rather than composing unrestricted natural-language answers.
- The match score is a ranking score, not a calibrated probability.
- Table extraction and complex layouts may require additional preprocessing.

## Demonstration and evaluation
Use `sample_document.txt` and the questions in the report. For a reproducible evaluation, the `evaluate()` function in `qa_engine.py` checks whether each expected phrase occurs in the returned answer or supporting evidence.
