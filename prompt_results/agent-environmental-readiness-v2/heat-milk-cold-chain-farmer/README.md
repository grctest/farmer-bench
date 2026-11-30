# heat-milk cold-chain farmer — audit index (renewed analysis, 2026-11-30 current-source trace)

**Lens:** Ambient heat warms bulk tanks and forces milk dumps, cutting saleable milk and quality; protection is the whole edge.

**Verdict:** Renewed 2026-11-30: ambient wiring, graded dumping and settlement stay live; WARM_TANK dead code, the cold-chain counterfactual and the alert enabling tool are resolved. **5 findings remain (2 Medium, 3 Low)**: no cooler-failure repair, binary status dump share, all-or-nothing service, unsignposted dump rejection, undocumented grade/dump split.

Renewed 2026-11-30 by current-source trace. Findings were re-checked against current `src/` and only those still reproducing are listed as open; closed items are recorded in `findings-and-fixes.md`.

## Evidence legend

- `[source-verified]` — direct read of the cited symbol in current `src/` at commit `b170effb`.
- `[runtime-probed]` — pure-function probe run with `node --experimental-strip-types` against current `src/` (no live model provider, no state/artifact writes).
- `[committed-artifact]` — declared lens present in `docs/reference/scripted-year-baseline.json` (read only; not modified).

No live model provider was invoked. No source, test, config, `lat.md`, prompt, or golden/reference artifact was modified during this renewal.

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
