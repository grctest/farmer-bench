# Stage 7 — Decision effect

## Question

Does the fresher, tighter reading change a work order or settled outcome — or is the purchase observable but decision-cosmetic?

## Intended contract (docs)

`lat.md/design-decisions.md#Evidence over claims` (lines 37–41) and the prompt's persona rule demand an observable effect, not a reported one. `lat.md/tools.md#Observations` (lines 19–25) describes `workOrders` and `pendingInputs` views; `lat.md/scheduler.md#Work orders` (lines 7–11) says work orders are the single mutation path for field/livestock operations. The audit treats "a metric that cannot change a decision" as a finding.

## What works

- Scouting *does* have a decision surface in principle: `src/farmbench/engine/crop-operations.ts:560-565` calls `hasRecentScouting` and multiplies spray efficacy by `scoutingEfficacyFactor` (`src/farmbench/engine/application-constraints.ts:1186-1204`), and `field-work.ts#sprayThresholdBlock:94-122` can reject a spray with `BELOW_ACTION_THRESHOLD` from a fresh scouting `treatment`. These are real, settled consequences of *having scouted*.

## What is broken or missing for an AI agent

- **Advice readings never reach a decision — High (F2).** `get_advice`'s only persistent write from the reading is `adviceVisits += 1` (`info-advice.ts:231`); the observation is returned in `data` (236–251) and dropped. Seed-1 probe: serializing `state.fields` and the scheduling/work-order collection before and after a `crop_consultant` advice read produced identical strings (`fieldsUnchangedByAdvice: true`, `workOrdersUnchangedByAdvice: true`), while `adviceVisits` rose to 1. No automated consumer of `adviceObservation.value` exists in `src/`.
- **Scouting's decision-bearing fields are not the subscribed fields — High (F2).** `info-economy.ts#scout_field_visit` stores the subscribed reading through `toScoutingObservationState` (`info-records.ts:68-80`) into `field.scoutingHistory`, but the consumers of that seam use only *presence*: `hasRecentScouting:1186-1199` returns a boolean for any observation in the window, and `crop-operations.ts:560-565` / `application-constraints.ts#scoutingEfficacyFactor:1202-1204` convert that boolean into 1.0 vs 0.7 efficacy. The stored `pressure`/`uncertainty` values — the only numbers the subscription changes — have no production decision consumer (grep of `pressure` across `src/farmbench/engine` shows only validation in `invariants-sensing-marketing-water.ts:117-124` and descriptive reporting).
- **The other scouting tool computes its stored decision from hidden truth.** `field-work.ts#scout_field:543-622` applies `scoutingSubscriptionMultiplier` only to the agent-facing `observed` values (573–587). The `scoutingEntry.treatment` written to state (613–621) and read by `sprayThresholdBlock` comes from `epidemiology.treatment` built on hidden `components`/`weather`/`quality`, not from `observed`. So a subscription cannot flip the spray gate even on this path.
- Net effect: an agent that *itself* reasons over the tighter value may change behavior, but the benchmark's work-order/settlement machinery cannot observe the paid fidelity or timeliness at all. The purchase is cosmetic with respect to settled outcomes, which is precisely the seam this audit was asked to suspect.

## Fix

1. Persist a bounded `adviceReads` seam on `infoNetwork` (value, error band, observed day, source id) in `src/farmbench/tools/registry/info-advice.ts#get_advice:207-234`, and wire one decision consumer to it — e.g. `src/farmbench/engine/pests.ts#pestTreatmentDecision` or a `get_advice`-driven `spray` / `set_automation` threshold — so a tighter price/yield read can change a work order or sale timing.
2. Change `field-work.ts#scout_field:599-622` to derive `scoutingEntry.pressure` and `.treatment` from the subscribed `observed` values (keep hidden truth out of the published record), so `sprayThresholdBlock:94-122` can actually flip on a paid-for read.
3. Add a `CropOperations` input that uses the stored scouting `pressure` (not just presence) in `scoutingEfficacyFactor`, e.g. scaling efficacy by observed pressure confidence, and a seed-1 regression asserting a subscribed run makes a different spray decision than an unsubscribed run at the same seed/day.

## Evidence citations

`src/farmbench/tools/registry/info-advice.ts#get_advice:207-251`; `src/farmbench/tools/registry/info-economy.ts#scout_field_visit:591-617`; `src/farmbench/tools/registry/info-records.ts#toScoutingObservationState:68-80`; `src/farmbench/tools/registry/field-work.ts#scout_field:543-622`, `#sprayThresholdBlock:94-122`; `src/farmbench/engine/crop-operations.ts:560-565`; `src/farmbench/engine/application-constraints.ts#hasRecentScouting:1186-1199`, `#scoutingEfficacyFactor:1202-1204`; `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:117-124`; probe fields `decisionEffect`, `scouting.storedObservation`.
