// Browser port of qa_engine.py: explainable document question answering using
// keyword search and rule-based reasoning. No NLP libraries, embeddings,
// language models, or RAG are used.

const STOP_WORDS = new Set([
  "a","an","the","is","are","was","were","be","been","being","of","to","in","on",
  "for","and","or","with","by","as","at","from","that","this","these","those",
  "what","which","who","whom","when","where","why","how","does","do","did",
  "can","could","would","should","will","shall","about","tell","me","please",
  "give","find","explain","list","name","according","document",
]);

const ALIASES = {
  "deadline": ["due date", "submission date", "last date"],
  "maximum marks": ["max marks", "total marks", "full marks"],
  "course": ["subject", "course title"],
  "university": ["institution", "college"],
  "format": ["file type", "document format"],
};

export function normalize(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").trim();
}

export function tokenize(text) {
  return normalize(text).split(/\s+/).filter((w) => w && !STOP_WORDS.has(w));
}

export function splitSentences(text) {
  // Deterministic punctuation-based segmentation; not a statistical NLP model.
  const cleaned = text.replace(/\s+/g, " ").trim();
  return cleaned
    .split(/(?<=[.!?])\s+|[\r\n]+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 8);
}

export function buildKnowledgeBase(text) {
  const sentences = splitSentences(text);
  const facts = sentences.map((sentence, idx) => {
    const words = tokenize(sentence);
    return { id: idx + 1, sentence, tokens: [...new Set(words)].sort(), length: words.length };
  });
  return { sentences, facts, sourceCharacters: text.length };
}

function expandQuery(question) {
  const q = normalize(question);
  const terms = new Set(tokenize(question));
  for (const [key, values] of Object.entries(ALIASES)) {
    if ([key, ...values].some((term) => q.includes(term))) {
      tokenize(key).forEach((t) => terms.add(t));
      values.forEach((v) => tokenize(v).forEach((t) => terms.add(t)));
    }
  }
  return terms;
}

function scoreSentence(question, sentence) {
  const qTerms = expandQuery(question);
  const sTerms = new Set(tokenize(sentence));
  if (!qTerms.size || !sTerms.size) return 0;
  let overlap = 0;
  for (const t of qTerms) if (sTerms.has(t)) overlap++;
  const coverage = overlap / qTerms.size;
  const precision = overlap / sTerms.size;
  // Favor coverage while retaining a small precision contribution.
  return Math.round((0.8 * coverage + 0.2 * precision) * 10000) / 10000;
}

function applyRules(question, sentence) {
  // Small transparent rule layer; returns an answer form when applicable.
  const q = normalize(question);
  const s = sentence.trim();
  const has = (xs) => xs.some((x) => q.includes(x));
  if (has(["when", "date", "deadline", "due"])) {
    if (/\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|\d{1,2}\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{4})\b/i.test(s)) return s;
  }
  if (has(["how many", "how much", "marks", "number", "count"])) {
    if (/\d/.test(s)) return s;
  }
  if (has(["what is", "define", "meaning", "explain"])) {
    if (/\b(is|are|means|refers to|defined as)\b/i.test(s)) return s;
  }
  return s;
}

export function answerQuestion(question, kb, threshold = 0.08) {
  if (!question.trim()) {
    return { answer: "Please enter a question.", confidence: 0, evidence: [], method: "validation" };
  }
  const ranked = [];
  for (const fact of kb.facts) {
    const score = scoreSentence(question, fact.sentence);
    if (score > 0) ranked.push([score, fact]);
  }
  ranked.sort((a, b) => b[0] - a[0] || a[1].id - b[1].id);
  if (!ranked.length || ranked[0][0] < threshold) {
    return {
      answer: "I could not find sufficient information in the uploaded document.",
      confidence: ranked.length ? ranked[0][0] : 0,
      evidence: [],
      method: "keyword search",
    };
  }
  const [bestScore, bestFact] = ranked[0];
  const answer = applyRules(question, bestFact.sentence);
  const evidence = [{ sentenceId: bestFact.id, text: bestFact.sentence, score: bestScore }];
  for (const [score, fact] of ranked.slice(1, 3)) {
    if (score >= Math.max(threshold, bestScore * 0.65)) {
      evidence.push({ sentenceId: fact.id, text: fact.sentence, score });
    }
  }
  return {
    answer,
    confidence: bestScore,
    evidence,
    method: "weighted keyword search + rule-based selection",
  };
}
