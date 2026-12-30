# Stage 3 — Component gate

## Claimed reality

`evaluateRation` refuses a ration missing a published component and reports the
specific deficiency.

## Trace

| Link | Where | Evidence class |
|---|---|---|
| Public tool | `manage_livestock action=feed` (`registry-livestock.ts#manageLivestock`, feed branch at `:391`) | source-verified |
| Completeness authority | `src/farmbench/engine/livestock-ration.ts#evaluateRation` (`:195`) | source-verified |
| Dairy branch | `evaluateRation` at `livestock-ration.ts:241-281`: label-only TMR (no persisted mix) → `code: 'RATION_INCOMPLETE'`, `missing: [...TMR_COMPONENTS]`, `outputMultiplier: 0.75`; persisted mix or component set is gated against `TMR_COMPONENTS`; optional mix evaluation at `:254-260` | source-verified |
| Feed handler gate | `evaluateRation(herd.speciesId, components, herd.daysSinceBirth, persistedMix)` at `registry-livestock.ts:646-652`; refusal condition at `:654-689` | source-verified |
| Refusal payload | `PRECONDITION_FAILED` with `rejectionCode: 'RATION_INCOMPLETE'`, `missingComponents`, `outputMultiplier`, `enablingTool: 'manage_livestock'`, `enablingAction: 'feed'`, `optInArg: 'allowIncompleteRation'` (`registry-livestock.ts:668-688`) | source-verified |
| Persisted mix seam | `lot.components` read at `:607-613`; `rationComponents = persistedMix ?? components` at `:613`; mixed lot saved into `herd.feedLot.components` at `:972-985` | source-verified |
| Night consumer | `herdDiscipline` re-evaluates from persisted `feedLot.components` (`livestock-husbandry.ts:283-287`) — never from a caller label | source-verified |
| Observation | `herd.ration` projection: `missing`, `complete`, `completeness`, `substituteOnly`, `outputMultiplier`, `code` (`observe-alerts.ts:4907`, `:4955-4967`, `:5173`) | source-verified |

## Evidence matrix

| Gate | Result | Evidence | Evidence class |
|---|---|---|---|
| Missing component is reported by name | yes — `missing` array (e.g. `['silage']`) | `livestock-ration.ts:262-279` | source-verified |
| Rejection is specific and non-destructive | yes — `PRECONDITION_FAILED` + `rejectionCode: 'RATION_INCOMPLETE'`, state unchanged | `registry-livestock.ts:668-688` | source-verified |
| Gate is on by default for a persisted mix | yes — `persistedMix !== undefined` forces refusal unless `allowIncompleteRation` | `registry-livestock.ts:654-662` | source-verified |
| Gate is on by default for a forbidden component | yes — `FORBIDDEN_COMPONENT` refused unless `allowHazard` | `registry-livestock.ts:654-662` | source-verified |
| Gate is *not* on by default for a bare declared incomplete ration | **no** — without `rationPolicy: strict` the feed proceeds at the haircut; the test documents this | `registry-livestock.ts:654-662`, `tests/ration-copper-safety.test.ts:139-170` | source-verified |
| Component-declared `tmr-ration` (no persisted mix) scores complete | **no** — early return forces 0.75 | `livestock-ration.ts:243-251` | source-verified (defect TMR-02) |
| Night pass uses persisted truth, not caller label | yes | `livestock-husbandry.ts:283-287` | source-verified |
| Deficiency disclosed to the agent after acceptance | yes — `rationComplete`, `rationCompleteness`, `missingComponents`, `outputMultiplier`, and `herd.ration` | `registry-livestock.ts:1065-1081`, `observe-alerts.ts:4907` | source-verified |

## Defect detail (TMR-02)

`evaluateRation('dairy_cow', fed, age, undefined)` returns 0.75 whenever
`fed.has('tmr-ration')` and `mixedComponents` is undefined
(`livestock-ration.ts:243-251`) — even if the same `fed` set also contains all
four `TMR_COMPONENTS`. A `tmr-ration` lot bought through `order_input` has no
persisted `components`, so a caller who correctly declares
`components: ['hay','silage','cattle-grain','mineral-mix']` on the feed call
gets a 0.75 score (and the handler debits those declared lots) instead of 1.0.
The same early return is reached by the Night pass after such a feed because
`feedLot.components` holds `['tmr-ration', ...declared]`.

## Verdict

**Partially functional.** The gate is live, state-derived and reports exact
missing components with an enabling tool when it refuses (persisted mix, strict
policy, forbidden component). Two gaps: it is opt-in per call for declared-only
rations, and it mis-scores a declared-component `tmr-ration` at 0.75 (TMR-02).

## Next enabling tool

`manage_livestock action=feed` with `allowIncompleteRation: true` (accept the
published haircut) or `manage_livestock action=minerals` for a forbidden
component; `mix_tmr` to produce a complete four-component lot.

