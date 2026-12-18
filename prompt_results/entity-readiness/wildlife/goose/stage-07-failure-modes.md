# Stage 7 — Failure modes and recovery

**Verdict: functionally pass** (each rejection is specific and non-destructive); one opacity caveat (WLD-G1) affects the below-threshold path.

Evidence basis: **source-verified**; no runtime probe.

## Enumerated goose failure modes

| Failure | Rejection path (exact symbol) | Specific? | Non-destructive / recoverable? | Class |
|---|---|---|---|---|
| Out-of-season / non-host sighting | `#wildlifePressure` (217–226) returns 0 for non-host crop and outside band; `#wildlifeObservation` (242–244) all-zero shortcut; `recordWildlifeObservation` (796–803) returns `recorded:false`; `scout_wildlife` returns `NO_WILDLIFE_OBSERVATION`, `costCents:0`, `damageModelActivated:false`, `enablingTool:'plant_field'` (`registry/wildlife.ts:78–93`) | Yes (`NO_WILDLIFE_OBSERVATION`, code registered at `tool-codes.ts:282,766`) | No seam, no charge, no ledger write; retry after planting | source-verified |
| Stale observation | `#freshWildlifeObservation` (533–548), `#observedWildlifePressureStatus` (586–622) → `pressure:null, stale:true, confidencePct`; `buildObservation` publishes null not stale numbers (`observe-alerts.ts:3931–3970`) | Yes (status flags) | Read-only; re-scout to refresh. **But** status/install fall back to hidden pressure for decisions (WLD-G1) | source-verified |
| Four-control cap | `installWildlifeControl:681–683` → `RECORD_CAP_EXCEEDED` (registered `tool-codes.ts:530`) | Yes | Return precedes ledger/state; remove/expire a control then retry. Goose has only 2 targeting controls, so cap is reachable only with other species' controls present | source-verified |
| Insufficient cash | Scout `registry/wildlife.ts:49–59` → `INSUFFICIENT_FUNDS` with `enablingTool:'borrow_operating_line'`, `requiredCents`, `cashCents`; install `wildlife.ts:688–690` → `INSUFFICIENT_FUNDS` | Yes | No mutation; borrow then retry | source-verified |
| Habituation / expiry | `#controlEfficacy` (272–291) decays to 0 past `persistenceDays`; `wildlifeDamageRemainingForSpecies` (424–426) ignores expired controls; install cap filter (675–677) frees the slot | Yes (efficacy 0 on status) | Auto-recoverable; re-install allowed after expiry | source-verified |
| Duplicate control | `installWildlifeControl:678–680` → `DUPLICATE_CONTROL` (registered `tool-codes.ts:214,739`) | Yes | No ledger/state write; choose another control | source-verified |
| Below-threshold install | `installWildlifeControl:703–705` → `BELOW_ECONOMIC_THRESHOLD` (registered `tool-codes.ts:201,738`); `advisoryOnly=true` research override | Yes | No posting; re-scout at higher pressure or opt into advisory. **But** gate input hidden on stale sighting (WLD-G1) | source-verified |
| Unknown field / product | `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT` (registered `tool-codes.ts:428,443`) | Yes | No mutation; correct id | source-verified |

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | All rejection codes registered in `tool-codes.ts` so they classify as agent rejections, not `HARNESS_ERROR` | source-verified | pass |
| Reachable | Guards run before ledger/state mutation | source-verified | pass |
| Executed | Each guard has a live caller in scout/install handlers | source-verified | pass |
| Effective | No cash/state change on any refusal | source-verified | pass |
| Observable/recoverable | Specific codes + `enablingTool` hints; **below-threshold gate opacity** on stale sighting | source-verified | partial — WLD-G1 |
| Settled/durable | Refusals are no-ops; invariants unaffected | source-verified | pass |
| Repeatable | All guards deterministic from public state except stale-sighting fallback | source-verified | pass |

**Conclusion.** Failure modes are specific, non-destructive and recoverable as required. The only blemish is that the below-threshold gate can be driven by hidden pressure after a sighting goes stale (WLD-G1), which is an observability/economics issue rather than a destructive-failure issue.
