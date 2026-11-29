# heat-milk cold-chain farmer — audit index (re-run)

**Lens:** Ambient heat warms bulk tanks and forces milk dumps, cutting saleable milk and quality; protection is the whole edge.

**Verdict:** Ambient wiring, graded dumping and settlement are live. No tool ends a cooler failure and `get_herd_status` reports a binary dump share. 5 open findings (2 medium, 3 low); three prior items resolved.

Re-run against current `src/` and `lat.md` at working tree `b170effb`. All deliverables in this folder were fully rewritten; stale prior content was replaced. Findings were re-checked against current source and only those still reproducing are listed as open.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at commit `b170effb`.
- `[runtime-probed]` — pure-function probe run with `node --experimental-strip-types` against current `src/` (no live model provider, no state/artifact writes).
- `[committed-artifact]` — declared lens present in `docs/reference/scripted-year-baseline.json` (read only; not modified).

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified during this re-run.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| Stage 1 — Orientation | Partial | Agent sees tank temperature and cooler status, but one read tool reports a binary dump share (F2). |
| Stage 2 — Tank warming | Works | Ambient heat reaches the nightly dairy tank tick and warms the stored temperature. |
| Stage 3 — Dump decisions | Works | Forced dumps remove saleable milk through a graded gate and a notice. |
| Stage 4 — Quality | Works-with-caveat | Quality is graded, but the grade/spoilage/dump split is undocumented (F5). |
| Stage 5 — Mitigation | Partial | Cooling actions mutate tank state, but cannot end a cooler failure (F1, F3). |
| Stage 6 — Settlement | Works-with-caveat | Milk sales settle real revenue with dump/spoilage deductions; rejection lacks enabling tool (F4). |
| Stage 7 — Profit | Works | A fixed-seed year rewards cold-chain management through realized milk revenue. |

## Design docs consulted

`lat.md/livestock.md#Dairy and processing`:65, `lat.md/crops.md#Yield and harvest`:27 (postharvest fallback), `lat.md/enterprise-economics.md` (sale/revenue), `lat.md/weather.md#Daily weather`:7, `lat.md/tool-domains.md#Schema fallbacks`:47, `lat.md/tool-catalog.md#Field and animals`:17, plus `README.md`.

## File index

- `stage-1-orientation.md` — Stage 1 — Orientation.
- `stage-2-tank-warming.md` — Stage 2 — Tank warming.
- `stage-3-dump-decisions.md` — Stage 3 — Dump decisions.
- `stage-4-quality.md` — Stage 4 — Quality.
- `stage-5-mitigation.md` — Stage 5 — Mitigation.
- `stage-6-settlement.md` — Stage 6 — Settlement.
- `stage-7-profit.md` — Stage 7 — Profit.
- `findings-and-fixes.md` — severity-ranked findings, exact file/symbol fixes, and re-verified resolved items.
