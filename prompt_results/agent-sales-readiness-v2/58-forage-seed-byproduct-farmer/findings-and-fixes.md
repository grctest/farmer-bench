# Findings and fixes — 58-forage-seed-byproduct-farmer

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## F-01 — sell_forage silently ignores caller price instead of reporting it (Medium)

**Evidence (source-verified):** `src/farmbench/tools/registry/markets.ts:513-647` never reads a caller price and returns no `ignoredArgs`; contrast `sell_product` at `:684-686` which echoes `FINISHED_GOOD_PRICE_ARGS`.

**Fix:** Add an `ignoredArgs` list for price aliases so an agent can confirm rejection.

## F-02 — Committed lens never exercises the RFV test (Medium)

**Evidence (source-verified):** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1425-1434` injects value/grade; `testForageLot` at `src/farmbench/engine/forage.ts:1040-1083` and the RFV factor at `src/farmbench/tools/registry/markets.ts:587,597-604` are not exercised.

**Fix:** Add a lane ordering a forage test, advancing past turnaround, and asserting a changed price per kg.

## F-03 — No seed or byproduct revenue path is correct by design (Info)

**Evidence (source-verified):** `src/farmbench/engine/input-market.ts:296-303`; `src/farmbench/engine/diversified-enterprises.ts:299-322`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:403-418`.

**Fix:** No code change; document the verified absence.

## F-04 — No runtime probe could be executed (Low)

**Evidence (environment):** No bun; Node cannot load TS CLI.

**Fix:** Run the seed-1 scripted year and record hay cash/RFV price.

## Fix order
1. F-01 (ignoredArgs echo). 2. F-02 (RFV lane). 3. F-04 (probe). 4. F-03 (document only).
