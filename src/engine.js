/* Deterministic ingest -> normalize -> analyze -> score pipeline. Pure ESM. */
import { TOOL, VERSION, scoreReport, rulesFromFindings } from './rules.js';

export const analyze = function(raw, opts) {
      const items = [], types = {}, keys = {};
      let maxDepth = 0, nodes = 0;
      const walk = (v, path, depth) => {
        nodes++; maxDepth = Math.max(maxDepth, depth);
        const t = Array.isArray(v) ? "array" : v === null ? "null" : typeof v;
        types[t] = (types[t] || 0) + 1;
        if (t === "object") {
          const seen = new Set();
          for (const k of Object.keys(v)) {
            keys[k] = (keys[k] || 0) + 1;
            if (seen.has(k)) items.push({id:"DUPLICATE_KEY", level:"high", where:path || "$", message:"Duplicate key '" + k + "' in the same object"});
            seen.add(k);
            walk(v[k], path ? path + "." + k : k, depth + 1);
          }
        } else if (t === "array") {
          v.forEach((x, i) => walk(x, path + "[" + i + "]", depth + 1));
        }
      };
      const src = String(raw || "");
      /* JSON.parse elimină cheile duplicate înainte să le vedem: le căutăm
         direct în text, ținând cont de adâncimea obiectelor. */
      const depths = new Array(src.length);
      let d = 0, inStr = false, escaped = false;
      for (let i = 0; i < src.length; i++) {
        const c = src[i]; depths[i] = d;
        if (inStr) {
          if (escaped) escaped = false;
          else if (c === "\\") escaped = true;
          else if (c === '"') inStr = false;
        } else {
          if (c === '"') inStr = true;
          else if (c === '{') d++;
          else if (c === '}') d = Math.max(0, d - 1);
        }
      }
      const seenByDepth = new Map(), keyRe = /"((?:\\.|[^"\\])*)"\s*:/g;
      let km;
      while ((km = keyRe.exec(src)) !== null) {
        const depth = depths[km.index] || 0;
        Object.keys(seenByDepth).forEach(function(k){ if (Number(k) > depth) seenByDepth.delete(Number(k)); });
        let set = seenByDepth.get(depth);
        if (!set) seenByDepth.set(depth, (set = new Set()));
        const key = km[1];
        if (set.has(key)) items.push({id:"DUPLICATE_KEY", level:"high", where:"$", message:"Duplicate key '" + key + "' in the same object"});
        set.add(key);
      }
      let data = null;
      try { data = JSON.parse(src); }
      catch (e) { items.push({id:"INVALID_JSON", level:"high", where:"input", message:String(e.message).slice(0,160)}); }
      if (data !== null) walk(data, "$", 1);
      if (maxDepth > (opts && opts.maxDepth || 12)) items.push({id:"DEEP_NESTING", level:"warn", where:"$", message:"Depth " + maxDepth + " exceeds the configured limit"});
      return {
        tool: "json-lens",
        summary: "Parsed " + nodes + " values across " + Object.keys(types).length + " types; max depth " + maxDepth + ".",
        metrics: {nodes, maxDepth, uniqueKeys:Object.keys(keys).length, findings:items.length, types:types},
        items
      };
    };

export function normalizeInput(raw, opts){
  let text = String(raw == null ? '' : raw).replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const maxLines = Math.max(1, Number(opts && opts.maxLines) || 100000);
  const lines = text.split('\n');
  const truncated = lines.length > maxLines;
  return { text: truncated ? lines.slice(0, maxLines).join('\n') : text, truncated: truncated };
}

export function checksum(text){
  let h = 2166136261;
  const s = String(text || '');
  for (let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function ingest(raw, opts){
  const norm = normalizeInput(raw, opts);
  const bytes = new TextEncoder().encode(norm.text).length;
  return { text: norm.text, bytes: bytes, lines: norm.text ? norm.text.split('\n').length : 0, checksum: checksum(norm.text), truncated: norm.truncated };
}

export function analyzeDocument(raw, opts){
  const input = ingest(raw, opts);
  const parsed = analyze(input.text, opts) || { summary: '', metrics: {}, items: [] };
  const sc = scoreReport(parsed);
  const items = Array.isArray(parsed.items) ? parsed.items : [];
  return {
    tool: TOOL,
    version: VERSION,
    summary: parsed.summary || '',
    metrics: Object.assign({}, parsed.metrics || {}, {
      bytes: input.bytes, lines: input.lines, checksum: input.checksum,
      findings: items.length, score: sc.score, grade: sc.grade,
      high: sc.counts.high, warn: sc.counts.warn, info: sc.counts.info
    }),
    score: sc.score,
    grade: sc.grade,
    counts: sc.counts,
    items: items,
    rules: rulesFromFindings(parsed)
  };
}
