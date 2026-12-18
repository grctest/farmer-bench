# Prompt budget truncation - agent readiness audit

**Lens.** The final prompt-window trimming preserves decision-critical alerts,
deadlines and enabling tools - and that this slice is live, observable and
lossless through the public tool surface and the 365-day season.

**Persona.** An AI agent playing a full season through tool calls. The intended
probe was a fixed-seed (`--seed 1`) season with the deterministic
`ScriptedProvider` (cross-checked with `MockProvider`), driving a busy
late-season day whose prompt overflows the discovered window and capturing
`transcript.json`. Per the runner brief, no test, benchmark or season simulation
was run: evidence here is source- and artifact-level, and the probe is replaced
by file/symbol live-caller chains.

**Verdict: READY-WITH-GAPS.** The window is discovered with honest degraded
labels, the trim order is explicit and recorded, the alert step keeps a
deadline floor, and the floor cut keeps the nearest alerts, deadlines and
critical enabling tools. The notice slice is lexicographic rather than
newest/actionable, the floor payload covers only alerts and deadlines, the
reduced-observability accountability field is dead, and the post-run evidence
chain (`transcript.json`, prompt text, provider-turn retention) cannot answer
what the agent saw.

**Finding counts:** Critical 0, High 5, Medium 8, Low 5 (18 total).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | Registry and dispatcher route every call; the text tool line shows 200 of 517 tools and the native schema payload (~1.56M chars) is not checked against context. |
| 2 | Window discovery | [02-window-discovery.md](02-window-discovery.md) | Explicit > model context x4 > 12k fallback, all labelled; schema chars uncounted on the default path; deterministic adapters advertise context 0. |
| 3 | Prompt assembly | [03-prompt-assembly.md](03-prompt-assembly.md) | Alerts, deadlines and the tool line render before trimming; the first cut then takes the lexicographic notice tail. |
| 4 | Overflow detection | [04-overflow-detection.md](04-overflow-detection.md) | `overflow` ends the day as `context_overflow` before any provider call; the floor can leave the prompt over budget while reporting no overflow. |
| 5 | Trim steps | [05-trim-steps.md](05-trim-steps.md) | Thirteen ordered steps; the first is the least protected, and the largest observation sections have no step. |
| 6 | Deadline survival | [06-deadline-survival.md](06-deadline-survival.md) | Nearest 8 deadlines and 8 deadline alerts are protected; rows past 8 and notice-carried deadlines are silently lost. |
| 7 | Enabling-tool survival | [07-enabling-tool-survival.md](07-enabling-tool-survival.md) | Enabling tools lead the slice and validate against the live registry; the floor cut can chop the tool line itself. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Window fields reach provider turns, but `transcript.json` is never written, the prompt is never stored, and turns are pruned at 5,000. |

See [findings-and-fixes.md](findings-and-fixes.md) for all 18 findings with severities,
evidence and exact fixes.

## Key static measurements

- `docs/reference/tools.json`: **517** registered tools.
- From `docs/reference/tools/*.json`: average tool name 17.41 chars; a 200-name slice is
  **3,878** chars; all 517 names would be **10,051** chars; the approximate
  `exportToolSchemas` payload is **1,556,000** chars (~389k tokens).
- Default 12k window with no counted schemas: `maxPromptChars` = 12,000 - 0 - 2,048 =
  **9,952** (output reserve 512 tokens x 4).

## Evidence labels

- **source-verified** - read in this checkout (file#symbol plus line).
- **committed-artifact** - measured from a committed artifact (`docs/reference/tools.json`,
  `docs/reference/tools/*.json`).
- **runtime-probed** - none; the runner brief forbids tests, benchmarks and long seasons,
  and no cheap probe was indispensable.
