# Stage 1 — Identity and line profile

## Verdict

Pass (source-verified). The `curing` profile matches the prompt's values and is exposed from state. One wording caveat: `curing` is a value-added `PROCESSING_LINES` entry only — it is not a `POSTHARVEST_LINES` entry (those are wash/pack, cooling, grading and florist grading).

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default opening, 365-day horizon. Not runtime-executed.

## Evidence matrix

| Gate | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_value_added_status` (phase `*`, `field_work`, readOnly), `build_processing_line` (phase `M/A/E`, `field_work`), `process_value_added_batch` (phase `M/A/E`, `field_work`) | `valueAddedToolEntries` orders 144.2 / 145.2 / 146.2; no `available` predicate, no prerequisite; provider-visible | `get_value_added_status` | none (read) | n/a | reads `state.extendedSystems.valueAdded` | publishes `profiles: PROCESSING_LINES`, `lines`, `batches`, `finishedLots` | n/a | `src/farmbench/tools/registry/value-added-processing.ts:193-325` | source-verified | Pass |
| Profile values | `PROCESSING_LINES.curing` | n/a | n/a | n/a | n/a | constant | echoed by `get_value_added_status.profiles.curing` and `valueAddedObservation.lineCatalog` | n/a | `src/farmbench/engine/value-added-processing.ts:134-153` | source-verified | Pass: capital 6,800,000¢, 90 kg/day, 0.72 yield, 90-day life, 3,000¢/kg, grade `cured`, input `meat` |
| Line cap | `MAX_PROCESSING_LINES` | enforced in `buildProcessingLine` and `assertValueAddedState` | n/a | n/a | n/a | rejects the 7th line with `RECORD_CAP_EXCEEDED`; invariant throws above 6 | `valueAddedObservation.maxLines` = 6 | n/a | `value-added-processing.ts:293, 801-803`; `src/farmbench/engine/state/invariants-extra.ts:1033-1040` | source-verified | Pass |
| State-derived status | `get_value_added_status` | phase `*` | `get_value_added_status` | read-only | n/a | lines projected from state with `usedTodayKg` keyed to `processedDayKey`; batch age/shelf life from persisted dates | `valueAddedObservation` also exposed in `buildObservation` | n/a | `tools/registry/value-added-processing.ts:193-325`; `src/farmbench/engine/observe-alerts.ts:2619-2802`; `src/farmbench/engine/observe.ts:6534-6541` | source-verified | Pass |
| Input alias surface | `PROCESSING_LINES.curing.inputAliases` | n/a | `process_value_added_batch` | alias gate in `processValueAddedBatch` | n/a | n/a | published in status profile | n/a | `value-added-processing.ts:144-160, 1005-1018` | source-verified | Partial — see F-01 (6 of 10 aliases unreachable) |

## Trace narrative

1. `get_value_added_status` reads the persisted `state.extendedSystems.valueAdded` seam (lines, batches, day keyed counters) and the static `PROCESSING_LINES` table.
2. `curing` is defined once in `PROCESSING_LINES` with `capitalCents 6_800_000`, `capacityKgPerDay 90`, `labourMinutesPerKg 22`, `energyCentsPerKg 540`, `yieldRatio 0.72`, `shelfLifeDays 90`, `grade 'cured'`, `salePriceCentsPerKg 3_000`, `inputProductId 'meat'`.
3. `buildProcessingLine` refuses the 7th owned line with `RECORD_CAP_EXCEEDED`; `assertValueAddedState` throws if `lines.length > 6`.
4. The same profile is published through `valueAddedObservation.lineCatalog` inside `buildObservation`, so a text-only agent sees it without calling status.

## Findings

- F-01 (Medium): the profile's `inputAliases` includes six ids that cannot be booked/measured in kg.

