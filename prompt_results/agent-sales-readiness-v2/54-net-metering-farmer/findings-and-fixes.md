# Findings and fixes — 54-net-metering-farmer

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## F-01 — Live tariff bypasses the catalog electricity price (Medium)

**Evidence (source-verified):** `src/farmbench/tools/registry/diversification.ts:253` calls `powerExportQuoteCents(state)` with no prices; `src/farmbench/engine/power-system.ts:60-77` falls back to 8c literals at `:48-51`; `src/farmbench/catalog/data/products/utility.json` publishes 12c.

**Fix:** Thread the validated utility price through ToolInvocationContext into `powerExportQuoteCents` and generation pricing.

## F-02 — Standalone surplus helper has no posting caller (Medium)

**Evidence (source-verified):** `src/farmbench/engine/power-system.ts:432-438` has no caller; only advisory text at `src/farmbench/tools/registry/diversification.ts:605`.

**Fix:** Wire through `sell_power_export` with lien/grid gates or delete.

## F-03 — Committed season evidence is an injected proxy (Medium)

**Evidence (source-verified):** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1388-1391`; `src/farmbench/engine/scoring.ts:450-452` only consumer; baseline `deltaCents 1195000`, `seed 3`.

**Fix:** Add a lane crediting the export meter and calling `sell_power_export`, with grid-down counterfactual.

## F-04 — No runtime probe could be executed (Low)

**Evidence (environment):** No bun; Node cannot load TS CLI.

**Fix:** Run seed-1 scripted year and record export cash.

## Fix order
1. F-01 (catalog tariff). 2. F-03 (real export lane). 3. F-02 (wire/remove helper). 4. F-04 (probe).
