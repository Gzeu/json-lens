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
export function formatText(r){
  const lines = ["=== JSON Lens ===", r.summary || "", ""];
  if (r.metrics) lines.push("Metrics: " + Object.entries(r.metrics).filter(([,v]) => typeof v !== "object").map(([k,v]) => k + "=" + v).join(", "));
  const items = Array.isArray(r.items) ? r.items : [];
  lines.push("", "Findings (" + items.length + "):");
  items.forEach((f, i) => lines.push((i + 1) + "). [" + (f.level || "info") + "] " + (f.where || "-") + " " + (f.id || "") + ": " + (f.message || "")));
  return lines.join("\n");
}
export function formatJson(r){ return JSON.stringify(r, null, 2); }
