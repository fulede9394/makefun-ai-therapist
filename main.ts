// Your AI Therapist's Diagnosis — make.fun entry
//
// The program writes one single-line diagnosis to
// $MAKEFUN_OUTPUT_DIR/entry.txt (default /output/entry.txt).
// The gate requires 1-200 UTF-8 characters, not only whitespace.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";

// Clinical session notes: the pieces of the diagnosis, kept separate
// so the wording can be audited piece by piece.
const SESSION_NOTES = Object.freeze({
  // Hard limits from the bounty gate.
  minChars: 1,
  maxChars: 200,
  outFile: "entry.txt",
  // The diagnosis, split at its natural beats: label, finding, turn.
  fragments: Object.freeze([
    "Diagnosis: chronic tab-hoarding",
    "you keep 47 tabs open to avoid one feeling,",
    "and the feeling has opened a tab of its own.",
  ]),
});

// Join the fragments into the single line the judge will read.
function noteDiagnosis(): string {
  const [label, finding, turn] = SESSION_NOTES.fragments;
  return `${label} — ${finding} ${turn}`;
}

// Audit the line before it is filed: length, single line, no stray
// whitespace, and the clinical label the judge expects.
function auditLine(line: string): void {
  if (line.length < SESSION_NOTES.minChars || line.length > SESSION_NOTES.maxChars) {
    throw new Error(`diagnosis is ${line.length} chars, outside 1-200`);
  }
  if (line.trim().length === 0) {
    throw new Error("diagnosis is only whitespace");
  }
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("diagnosis must be a single line");
  }
  // Guard against invisible control characters sneaking into the filing.
  if (/[\u0000-\u001f\u007f]/.test(line)) {
    throw new Error("diagnosis contains control characters");
  }
  if (!line.startsWith("Diagnosis:")) {
    throw new Error("diagnosis must open with its clinical label");
  }
}

// Fingerprint a text so the filed copy can be checked byte for byte.
function fingerprintLine(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

// Resolve the output folder from the environment, defaulting to /output.
function locateOutput(): string {
  return process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
}

// File the diagnosis, then read it back and compare it byte for byte.
async function fileEntry(): Promise<void> {
  const line = noteDiagnosis();
  auditLine(line);

  const folder = locateOutput();
  await mkdir(folder, { recursive: true });
  const target = join(folder, SESSION_NOTES.outFile);
  await writeFile(target, line, "utf8");

  const filed = await readFile(target, "utf8");
  if (filed !== line) {
    throw new Error("filed diagnosis differs from the audited line");
  }
  console.log(`diagnosis filed (${line.length} chars, sha256 ${fingerprintLine(line)})`);
  console.log(line);
}

await fileEntry();
