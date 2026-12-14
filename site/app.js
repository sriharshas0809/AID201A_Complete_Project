import { buildKnowledgeBase, answerQuestion } from "./qa_engine.js";

const $ = (id) => document.getElementById(id);
const status = (msg, kind = "") => {
  $("status").textContent = msg;
  $("status").className = `status ${kind}`;
};

async function readPdf(buffer) {
  const pdfjs = await import("https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";
  const pdf = await pdfjs.getDocument({ data: buffer }).promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const content = await (await pdf.getPage(i)).getTextContent();
    pages.push(content.items.map((it) => it.str + (it.hasEOL ? "\n" : " ")).join(""));
  }
  return pages.join("\n");
}

async function readDocx(buffer) {
  if (!window.mammoth) throw new Error("DOCX reader failed to load");
  const { value } = await window.mammoth.extractRawText({ arrayBuffer: buffer });
  return value;
}

async function readFile(file) {
  const ext = file.name.split(".").pop().toLowerCase();
  if (ext === "txt") return file.text();
  if (ext === "pdf") return readPdf(await file.arrayBuffer());
  if (ext === "docx") return readDocx(await file.arrayBuffer());
  throw new Error("Unsupported format. Please upload PDF, DOCX, or TXT.");
}

let kb = null;

function load(text, name) {
  if (!text.trim()) {
    status("No readable text was extracted. For scanned PDFs, OCR is not included in this version.", "warn");
    return;
  }
  kb = buildKnowledgeBase(text);
  status(`Processed ${name}: ${kb.sentences.length} sentence records added to the Knowledge Base.`, "ok");
  $("empty").hidden = true;
  $("workspace").hidden = false;
  $("result").hidden = true;
  $("m-facts").textContent = kb.facts.length;
  $("m-chars").textContent = kb.sourceCharacters.toLocaleString();
  const list = $("facts");
  list.replaceChildren(...kb.facts.map((f) => Object.assign(document.createElement("li"), { textContent: f.sentence })));
  $("question").focus();
}

$("file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  status(`Reading ${file.name}…`);
  try {
    load(await readFile(file), file.name);
  } catch (err) {
    status(`Could not read ${file.name}: ${err.message}`, "error");
  }
});

$("sample").addEventListener("click", async () => {
  try {
    const res = await fetch("sample_document.txt");
    load(await res.text(), "sample_document.txt");
  } catch (err) {
    status(`Could not load sample: ${err.message}`, "error");
  }
});

$("ask").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!kb) return;
  const r = answerQuestion($("question").value, kb);
  $("result").hidden = false;
  $("answer").textContent = r.answer;
  $("meta").textContent = `Method: ${r.method} | Match score: ${r.confidence.toFixed(3)}`;
  $("evidence-wrap").hidden = !r.evidence.length;
  $("evidence").replaceChildren(
    ...r.evidence.map((item) => {
      const li = document.createElement("li");
      const tag = document.createElement("strong");
      tag.textContent = `Sentence ${item.sentenceId} (score ${item.score.toFixed(3)}): `;
      li.append(tag, item.text);
      return li;
    })
  );
});
