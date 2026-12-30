# Stage 1 — Identity and line profile

## Verdict

Pass (source-verified). The `canning` profile is present in the published `PROCESSING_LINES` map with the specified constants, the six-line cap is enforced in both build and invariant code, and the status tool returns profiles, lines and batches derived from persisted state.

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default `buildStartingState` opening, 365-day / 1,460-tick horizon. Not runtime-executed.

## Evidence matrix

| Gate | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_value_added_status` (read-only, phase `*`, schema keys `action`, `lineId`, `batchId`) | `valueAddedToolEntries`, order 146.2, domain `field_work`; no prerequisite or `available` gate; admitted in every phase | `get_value_added_status` handler | None (read-only) | Called directly each round | Reads `extendedSystems.valueAdded.lines/batches` and, for finished lots, `inventory`; validated by `assertValueAddedState` | Returns `lines`, `batches`, `profiles`, `finishedLots`, per-line capacity/used/remaining, batch ages and shelf-life remaining, register price and expected revenue | No ledger posting | `src/farmbench/tools/registry/value-added-processing.ts:193-319`; `src/farmbench/engine/value-added-processing.ts:61-207` | source-verified | Pass |
| Reachable | `get_value_added_status` | Domain `field_work`; tool is always admitted (`availableToolsForState` only gates `LIVESTOCK_ONLY_TOOLS` and domain prerequisites) | Same | None | None | No hidden state required | `profiles` includes `canning` | None | `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified | Pass |
| Effective | `PROCESSING_LINES.canning` | Object literal | n/a | n/a | n/a | Static read-only profile | Values: capital 3,200,000¢, 240 kg/day, 0.9 yield, 365-day shelf life, 1,200¢/kg, `inputProductId: 'produce'` | n/a | `src/farmbench/engine/value-added-processing.ts:88-120` | source-verified | Pass |
| Bounded | `MAX_PROCESSING_LINES = 6` | Used by `buildProcessingLine` and `assertValueAddedState` | `buildProcessingLine`; invariant hub | Reject `RECORD_CAP_EXCEEDED` before ledger | `runTick` -> `assertStateInvariants` | Lines array bounded at 6; duplicate line kinds refused; structure cap not a separate line cap | `valueAddedObservation.maxLines` publishes 6 | No posting on refuse | `value-added-processing.ts:293-295, 785-810`; `state/invariants-extra.ts:1030-1050`; `state/invariants.ts:168` | source-verified | Pass |
| Postharvest distinction | `POSTHARVEST_LINES` | Own object in `postharvest.ts`; no `canning` entry | n/a | n/a | `advancePostharvestNight` | Postharvest seam is separate (`extendedSystems.postharvest`) | `postharvest` view separate from `valueAdded` | Postharvest capital is `equipment`, value-added is `structures` | `src/farmbench/engine/postharvest.ts:47-105`; `value-added-processing.ts:848-862` | source-verified | Pass |

## Trace narrative

1. `PROCESSING_LINES.canning` is one static profile object. Its fields match the audit target: 3,200,000¢ capital, 240 kg/day, 0.9 yield ratio, 365-day shelf life and 1,200¢/kg register price.
2. `MAX_PROCESSING_LINES` is 6. `buildProcessingLine` checks `lines.length >= 6` before posting capital, and `assertValueAddedState` rejects any persisted state with more than 6 lines on the invariant pass. Because there are eight published line kinds but only six may be installed, the cap is reachable and meaningful.
3. `POSTHARVEST_LINES` is a distinct registry for wash/pack, cooling and grading. It has no `canning` row, so the postharvest and value-added surfaces cannot shadow each other.
4. `get_value_added_status` exposes the full `PROCESSING_LINES` table plus the persisted lines and batches. It does not need a line to exist before reporting the catalog, which is suitable for first-call discovery.

## Findings and open questions

- No defect in this stage.
- Note for stage 9: the published canning profile (365-day shelf life) means a normal ambient batch produced during year 0 cannot expire inside the 365-day horizon.
