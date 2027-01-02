# JSON Lens

[![CI](https://github.com/gzeu/json-lens/actions/workflows/ci.yml/badge.svg)](https://github.com/gzeu/json-lens/actions/workflows/ci.yml)
[![Node.js 20+](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Zero dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> Inspect JSON documents for structure, depth, type distribution and duplicate object keys without installing anything.

![Workbench](assets/screenshot-desktop.png)

_Interactive workbench — open `index.html` or enable GitHub Pages._

## Features

- Walks nested objects and arrays with path tracking
- Detects duplicate keys in the same object
- Reports depth, key counts and value-type histogram
- Strict CLI gate and offline workbench

## Quick start

```bash
git clone https://github.com/gzeu/json-lens.git
cd json-lens
npm test
node cli.js --help
```

## Usage

Analyze a file or stdin (text or JSON):

```bash
node cli.js sample.txt
node cli.js - --json < input.txt
node cli.js sample.txt --strict
```

Exit code is `1` in `--strict` mode when a `high` severity finding is present, otherwise `0`.

### CLI

```bash
node cli.js <path|-> [--json] [--strict] [--max-lines N]
```

### Library API

```js
import { analyze, formatText, formatJson } from "./src/core.js";

const report = analyze(sampleText);
console.log(formatText(report));
console.log(formatJson(report));
```

## Browser workbench

Open `index.html` locally (or enable GitHub Pages) for the interactive, offline workbench. No data leaves your browser.

## Development

```bash
npm test
```

## License

MIT — see [LICENSE](LICENSE). Security policy: [SECURITY.md](SECURITY.md).

---

## Related local-first tools

- [csv-profiler](https://github.com/Gzeu/csv-profiler)
- [config-diff](https://github.com/Gzeu/config-diff)
- [perchance-ai-prompt-library](https://github.com/Gzeu/perchance-ai-prompt-library)

Built as part of the local-first, zero-dependency toolkit family: deterministic CLI + browser workbench, no accounts or API keys.
## Architecture & system contract

This repository uses the v2 modular system layout:

- Pure pipeline: ingest → normalize → rules → score → report → baseline diff
- Modules: `src/rules.js` (rule registry), `src/engine.js` (deterministic engine), `src/report.js` (formatters + diff), `src/core.js` (public facade)
- CLI subcommands: `analyze`, `check`, `diff`, `fmt`, `init`, `help` with `--json`, `--strict`, `--format`, `--baseline`, `--max-lines`
- Machine-readable reports: versioned JSON, text, Markdown and SARIF
- Offline browser workbench with Analyze / Findings / Baseline / Report tabs sharing the same core as the CLI
- Full design, data contract and test matrix: `ARCHITECTURE.md` and `docs/SPEC.md`
