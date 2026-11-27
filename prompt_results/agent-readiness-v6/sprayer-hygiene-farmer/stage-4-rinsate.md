# Stage 4: Rinsate — sprayer-hygiene farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

Legal paid disposal versus illegal seeded detection and fine, bounded records, unique ids, cash/ledger posting, default behaviour, aliases and recovery.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_sprayer action=rinsate` (`field_work`, `M/A/E`) | source-verified |
| Provider schema / aliases | `legal`, `machineId`, `machine_id` in fallback; default `legal=true` because handler uses `input['legal'] !== false` (line 86) | source-verified |
| Handler | `tools/registry/sprayer-hygiene.ts:84-114` passes handler-derived `legal` into engine and returns `id`, `legal`, `costCents` | source-verified |
| Engine mutation | `engine/sprayer-hygiene.ts#disposeRinsate` (466-518): 1,500 cents legal; 25,000-cent fine on detected illegal roll (`RINSATE_DETECTION_PROBABILITY=0.25`); bounded at 12 | source-verified |
| Scheduler / Night caller | No Night caller; the action is synchronous at invocation | source-verified |
| Persisted state / invariants | `id = RINSE-<year>-<day>-<length+1>` (line 496); no deletions exist in the seam, so ids stay unique while records are retained; `assertSprayerHygieneState` bounds the list | source-verified |
| Observation / alert | `status` reports `rinsateRecords` count (line 192) | source-verified |
| Ledger / NAV / scoring | `pay()` posts one balanced entry for `cost+fine` and recomputes cash from the ledger (507-512) | source-verified |

## Positive path

With `legal` omitted or true, the handler defaults to legal disposal, charges 1,500 cents once and stores a bounded record with a deterministic unique id.

## Negative / guard path

Illegal disposal with a failed detection roll posts no fine; a detected roll requires `cost+fine` cash or returns `INSUFFICIENT_FUNDS` with pristine state. Unregistered machine → `NOT_FOUND` plus enabling tool; 13th record → `RECORD_CAP_EXCEEDED`; retry after adding cash or registering succeeds.

## Exact source citations

- `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate`, constants at lines 40-42
- `src/farmbench/tools/registry/sprayer-hygiene.ts#manage_sprayer`

## Evidence labels

**source-verified**; no runtime probe. The seeded detection probability is a source constant, not a probed outcome.

## Stage-specific findings

No source-verified defect at this stage. A test-only observation is that the rinsate id uses `length+1` while the notice id uses `length` (line 535); both remain unique because neither list has a removal path.
