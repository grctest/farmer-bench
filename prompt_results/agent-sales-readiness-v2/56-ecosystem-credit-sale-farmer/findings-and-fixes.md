# Findings and fixes — 56-ecosystem-credit-sale-farmer

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## F-01 — Sales observation publishes zero payment terms and zero evidence (High)

**Evidence (source-verified):** `src/farmbench/engine/observe.ts:1579-1590` declares real fields; `src/farmbench/engine/observe-views.ts:1063-1073` writes literal zeros; `src/farmbench/engine/ecosystem-markets.ts:277-280,324-327` produces non-zero quotes.

**Fix:** Populate from record quote/catalog price and filed-operation evidence count; add an observation assertion test.

## F-02 — Two settlement authorities with divergent price sources (Medium)

**Evidence (source-verified):** `src/farmbench/tools/registry/advanced-systems.ts:1627-1651`, `src/farmbench/engine/financial-lifecycle.ts:253-293`, `src/farmbench/engine/ecosystem-markets.ts:501-515`; dedup only via note string.

**Fix:** Extract one authority with a persisted unique settlementId and one price source.

## F-03 — Prompt premise no scored NAV bucket is stale (Info)

**Evidence (source-verified):** `src/farmbench/engine/scoring.ts:150-165,676-698,721-722,1041`; `src/farmbench/runner/results.ts:94`.

**Fix:** Correct the audit prompt; keep F-01 as the real gap.

## F-04 — Committed season evidence is a shared proxy (Medium)

**Evidence (source-verified):** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1400-1407` injects traceabilityCreditCents; baseline hashes match lens 55.

**Fix:** Add a lane exercising enroll/verify/settle/clawback/expire on a catalog program.

## Fix order
1. F-01 (observation terms). 2. F-02 (single settlement authority). 3. F-04 (dedicated lane). 4. F-03 (prompt correction).
