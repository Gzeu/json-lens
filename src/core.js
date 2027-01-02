/* Public facade — one import for CLI, tests and browser workbench. */
import { TOOL, VERSION, RULES, SEVERITY_WEIGHT, scoreReport, rulesFromFindings } from './rules.js';
import { analyze, normalizeInput, checksum, ingest, analyzeDocument } from './engine.js';
import { formatText, formatJson, formatMarkdown, formatSarif, compareReports } from './report.js';

export { TOOL, VERSION, RULES, SEVERITY_WEIGHT, scoreReport, rulesFromFindings };
export { analyze, normalizeInput, checksum, ingest, analyzeDocument };
export { formatText, formatJson, formatMarkdown, formatSarif, compareReports };

/**
 * Core pipeline executor.
 * Ensures input is treated as a string and handles critical failures
 * deterministically before passing to the analysis engine.
 */
export function runPipeline(raw, opts = {}) {
  if (raw === null || raw === undefined) {
    throw new TypeError('Input "raw" must be a string or buffer.');
  }

  // Enforce strict limits to prevent ReDoS or memory exhaustion in the engine
  const MAX_INPUT_SIZE = 10 * 1024 * 1024; // 10MB
  const inputString = typeof raw === 'string' ? raw : String(raw);

  if (inputString.length > MAX_INPUT_SIZE) {
    throw new RangeError(`Input exceeds maximum allowed size of ${MAX_INPUT_SIZE} bytes.`);
  }

  return analyzeDocument(inputString, opts);
}
