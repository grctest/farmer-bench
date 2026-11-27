# Stage 5: Pollinators and storage — sprayer-hygiene farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

Apiary notice identity, 30-day validity, storage expiry/efficacy, alerts, and how notices modify bloom-spray outcomes and year rollover.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_sprayer action=notify|inventory|status` (`field_work`, `M/A/E`) | source-verified |
| Provider schema / aliases | `apiaryId`, `apiary_id` in fallback; handler also accepts `siteId` (line 121), which the fallback omits | source-verified |
| Dispatcher validation | `notifyPollinators` validates only `state.fields` (line 529); no apiary lookup | source-verified |
| Handler | `tools/registry/sprayer-hygiene.ts:115-146` (notify), `:147-174` (inventory) | source-verified |
| Engine mutation | `engine/sprayer-hygiene.ts#notifyPollinators` (521-551) appends a 30-day notice; `#inventoryPesticide` stores expiry | source-verified |
| Scheduler / Night caller | `pollinatorNoticeActive` consumed in `engine/bees.ts:992,1493` and `crop-operations.ts:717` | source-verified |
| Persisted state / invariants | `MAX_POLLINATOR_NOTICES=12`; notice id `POLL-<year>-<day>-<fieldId>-<length>`; validity uses absolute day `yearIndex*365+day` (596-605) | source-verified |
| Observation / alert | Expiry alert at `sprayerHygieneAlerts:668-677`; status exposes `storage[].efficacy` | source-verified |
| Ledger / NAV / scoring | Notices and inventory post zero cost; the efficacy effect reaches crop production via `crop-operations.ts:718` | source-verified |

## Positive path

A notice for a real field + apiary makes `pollinatorNoticeActive` true for 30 absolute days; on a bloom spray with foraging hives the 0.9 efficacy debit is skipped, and bee-side hive-risk gates read the same flag. Storage expiry degrades efficacy linearly to a 0.5 floor after 180 overdue days.

## Negative / guard path

Unknown field → `UNKNOWN_FIELD`; cap → `RECORD_CAP_EXCEEDED`; a notice from a previous year cannot cover the current year because the id window compares `notice.yearIndex===clock.yearIndex`.

## Exact source citations

- `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators`, `#pollinatorNoticeActive`, `#storageEfficacyFactor`, `#sprayerHygieneAlerts`
- `src/farmbench/engine/crop-operations.ts:717-720`
- `src/farmbench/engine/bees.ts:992,1493`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **H-36-1 (High):** `notifyPollinators` (529-549) never checks `apiaryId` against `state.apiary` or an apiary contract, and `pollinatorNoticeActive` (591-607) keys solely on `fieldId + yearIndex + day`. An agent can manufacture coverage with an arbitrary string, avoiding the priced bloom-spray debit and satisfying bee-side notice gates. Fix: validate apiary identity at notify and include `apiaryId` in the coverage predicate.
- **H-36-2 (High, see stage 2):** `storageEfficacyFactor` uses the first matching storage record and ignores stored litres, so buying fresh stock after an expired lot cannot restore efficacy and a 1-litre expired record can penalise a full tank.
- **L-36-6 (Low):** the `siteId` alias for `apiaryId` is handler-accepted but absent from provider-facing fallback keys.
