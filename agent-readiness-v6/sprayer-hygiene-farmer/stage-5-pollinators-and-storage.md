# Stage 5: Pollinators and storage — sprayer-hygiene-farmer

## Stage verdict

Partially functional (notice/expiry mechanics real; identity and rollover gaps — source-verified)

## Scope

`manage_sprayer action=notify`/`inventory`/`status`: field/apiary notice identity, 30-day validity, storage expiry/efficacy, alerts and bloom-spray outcomes; year rollover arithmetic.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_sprayer` notify/inventory/status actions — single registered entry | source-verified |
| Provider schema / fallback / aliases | Fallback JSON includes `apiaryId`/`apiary_id`; handler mirrors snake aliases at dispatch | source-verified |
| Dispatcher validation | Dispatcher schema/caps validation; unknown field or absent seam returns typed rejection | source-verified |
| Handler | `notifyPollinators` appends a `POLL-` record; `pollinatorNoticeActive` checks same-year 30-day window | source-verified |
| Engine mutation | `storageEfficacyFactor` degrades after expiry (floor 0.5); `sprayEfficacyMultiplier` combines stock and contamination | source-verified |
| Scheduler / Night caller | Bee pollination gate (`bees.ts`) and spray completion read `pollinatorNoticeActive` at settlement | source-verified |
| Persisted state / invariants | `MAX_POLLINATOR_NOTICES=12`, `MAX_STORAGE_RECORDS=24`; ids bounded; expiry stored as year/day | source-verified |
| Observation / alert | `sprayerHygieneAlerts` reports expired stock; spray work-order result names `manage_sprayer notify` when uncovered | source-verified |
| Ledger / NAV / scoring | No direct posting on notice; efficacy/standing effects reach yield and lot value in `computeNav` | source-verified |

## Positive path

A valid notice for a field plus a real apiary suppresses bloom-spray pollination harm for 30 days; expired stock reduces efficacy after its shelf life.

## Negative / guard path

A notice older than 30 days or from a different year is inactive; an unknown apiary id is currently accepted as coverage (M-36-3), and a cross-year notice cannot cover post-rollover bloom.

## Exact source citations

- src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators#pollinatorNoticeActive#POLLINATOR_NOTICE_VALID_DAYS
- src/farmbench/engine/bees.ts#pollinatorNoticeActive
- src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor

## Evidence labels

**source-verified** for all traced rows; **historical** for any prior audit lead; **committed-artifact** for the published reference. No row is **runtime-probed**: no test, script, probe, CLI command or provider was run.

## Stage-specific findings


- **M-36-3 (Medium)** — Apiary identity unvalidated and notice window is year-local.
