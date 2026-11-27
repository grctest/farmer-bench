# Findings and fixes — 55-biogas-revenue-farmer

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

## F-01 — Digester has no feedstock mass accounting (Medium)

**Evidence (source-verified):** `src/farmbench/engine/diversified-enterprises.ts:1015-1017` computes digestate from herd head; `manure-storage.ts` nightly drawdown never writes a digester feedstock field.

**Fix:** Debit manure storage into a persisted feedstock field and gate output on it.

## F-02 — Committed season evidence is a shared traceability proxy (Medium)

**Evidence (source-verified):** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1392-1399` and `:1400-1407` use the same patch; baseline gives lenses 55 and 56 identical hashes.

**Fix:** Add a digester lane asserting other_income and soil nitrogen deltas.

## F-03 — Observation labels NAV delta as annual digester revenue (Low)

**Evidence (source-verified):** `src/farmbench/engine/observe-views.ts:1058` uses `digesterNavDeltaCents()` (200,000c) vs published 1,000,000c at `src/farmbench/engine/diversified-enterprises.ts:283-284`.

**Fix:** Report the published annual revenue under that key; add a separate NAV-delta field.

## F-04 — Digestate coproduct credit is a valuation, not a sale (Low)

**Evidence (source-verified):** `src/farmbench/engine/diversified-enterprises.ts:1035-1051` credits other_income with no buyer; `:313-319` marks digestate NOT_SELLABLE.

**Fix:** Rename to `coproductValuationCents`.

## Fix order
1. F-01 (feedstock debit). 2. F-02 (dedicated lane). 3. F-03 (observation label). 4. F-04 (valuation label).
