# Stage 5 — Conflict and disclosure

## Stage verdict

**Fully functional.** `sellsRecommendation: false` is published and discounted correctly, and the source is disclosed alongside every paid source.

## Persona question

Can the agent see that this source has no conflict of interest, and compare it with conflicted/expensive sources before spending hours?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | no-source comparison report `info-advice.ts:303-322`; per-source `conflictOfInterest` `:576` | source-verified |
| Registration / availability predicate | single phase-`*` entry `info-advice.ts:201-212` | source-verified |
| Handler | `sources` map with `conflictOfInterest: source.sellsRecommendation` `:286-302`; `adviceConflictDiscount` `info-network.ts:365-368` | source-verified |
| Engine mutation | none | source-verified |
| Scheduler / Night caller | n/a | source-verified |
| Persisted state + invariants | `AdviceObservation.conflictOfInterest` `info-network.ts:290-303` | source-verified |
| Observation / alert | `adviceSignalView` conflict field `market-advice.ts:396-424` | source-verified |
| Ledger / NAV settlement | n/a | source-verified |
| Exact source symbols | `sellsRecommendation`, `adviceConflictDiscount`, `adviceQualityMultiplier`, `conflictOfInterest` | source-verified |

## Full trace

`PUBLISHED_ADVICE_SOURCES` sets `sellsRecommendation:false` for `extension_bulletin` (`info-network.ts:72`). `adviceConflictDiscount('extension_bulletin')` returns 1 (no discount), versus 0.9 for a conflicted source (`:365-368`), and feeds `adviceQualityMultiplier` (`:376-384`) which yields 0.76 for this source. The no-source report publishes `conflictOfInterest` for every source in one `sources` array (`info-advice.ts:286-302,318`), and the source read publishes `conflictOfInterest: source.sellsRecommendation` (`:576`). `adviceObservation` carries `conflictOfInterest` into the persisted observation (`info-network.ts:352`) and `adviceSignalView` re-discloses it (`market-advice.ts:416`). The only other conflicted-source consumer, `machinery.ts:701`, reads `equipment_dealer`'s flag, not this source. All **source-verified**.

## Positive and negative regression scenarios

- **Positive:** `get_advice` with no source lists `extension_bulletin` with `conflictOfInterest:false` alongside `crop_consultant:true` and `equipment_dealer:true`; `adviceConflictDiscount('extension_bulletin') === 1`.
- **Negative:** Flipping the published flag to `true` must lower `adviceQualityMultiplier` and show `conflictOfInterest:true` in every published view; caller-supplied `conflictOfInterest:false` must never override the state-derived flag.

## Stage findings

None. **source-verified**.
