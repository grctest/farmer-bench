# Stage 7: Tools and price

Status: **Build/settle/apply tools exposed; no caller price path.**

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## Probe status
- Intended: `bun run farmbench run --driver scripted_farm_year --seed 1` (plus a second fixed seed for lenses 59/60). NOT RUN; see Evidence standard.

## What the source shows
- `build_digester` (`:362`), `settle_biogas_revenue` (`:387`), `apply_digestate` (`:448`), `get_enterprise_status` (`:488`) in `diversificationToolEntries` (`:92`), spread at `src/farmbench/tools/registry.ts:187`.
- Handlers pass state/clock only (`:369,394,456-465`). No seed/byproduct sale (`byproductSaleGate`). Verdict: **works**.
