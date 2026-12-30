# Stage 7 — Repair and parts

**Verdict for this stage: fully functional (source-verified).** Both machine
repair and structure repair exist and are priced from engine authorities.

## Requirement

`repair_machine` quotes through `repairQuoteCents`/`repairNetNavCents`; downtime
2 or 4 days + parts delay (0 in stock / 5 peak / 2 otherwise), −1 express, −1
yard, floored at 1; express 1.5×; yard = half cash quote + spare-parts lot +
worker skill ≥0.5 for 4 crew-hours; `repair_structure` restores a building's
condition and resale with storm damage capped at 40%; a failed bin or silo adds
0.25 spoilage.

## Evidence matrix

| Gate | Status | Evidence class | Source symbol | Note |
|---|---|---|---|---|
| Machine quote authority | pass | source-verified | `src/farmbench/engine/machinery.ts#repairQuoteCents`, `#dealerRepairQuoteCents`, `#machineRepairQuote` | quote priced on current realistic resale basis |
| Net NAV | pass | source-verified | `#repairNetNavCents`, `#repairValueGainCents` | gain − cash |
| Downtime | pass | source-verified | `#repairDowntimeDays`, `#repairPartsDelayDays`, `#isPeakRepairSeason` | base 2/4 + parts (0/2/5) − express − yard, floor 1; peak days 110–150, 270–310 |
| Express 1.5× | pass | source-verified | `#REPAIR_EXPRESS_MULTIPLIER` (1.5) | applied in `repairQuoteCents` |
| Yard half cash | pass | source-verified | `#machineRepairQuote` (`vendor === 'yard'` → labour = half quoted) | parts value added from inventory |
| Yard parts/skill/4h | pass | source-verified | `src/farmbench/tools/registry/machinery-repair.ts#repair_machine` | requires `spare-parts` lot ≥1, worker skill ≥0.5, 4 crew-hours, fatigue gates on owner/worker |
| Repair state | pass | source-verified | same | sets `outOfService`, `readyTick`, `repairVendor`, `partsStatus`, `repairResumeWorkOrderIds` |
| Once-key ledger | pass | source-verified | `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`, `#repairLedgerOnceKey` | repeated settlement returns `ALREADY_SETTLED` |
| Structure repair gate | pass | source-verified | `src/farmbench/tools/registry/machinery-repair.ts#repair_structure` | requires a completed loader `construct` order as the last construct on the structure, and the machine delivered/grounded/laid-up checks |
| Structure repair economics | pass | source-verified | same; `#assetFullConditionValueCents` | cost = basis × gain%; resale recomputed on the same basis |
| Structure gain cap | pass | source-verified | `STRUCTURE_REPAIR_MAX_CONDITION_GAIN_PCT` (25) | caller gain clamped |
| Storm damage cap | pass | source-verified | `src/farmbench/engine/infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT` (40) | storm damage-storm computation clamps |
| Failed bin/silo spoilage | pass | source-verified | `#FAILED_BIN_SPOILAGE_STEP` (0.25), `#failedStorageSpoilageFactor` | applied by Night shrink and crop quality |
| Failed structure clears on full repair | pass | source-verified | `#clearLinkedStorageFailure` | called when repaired condition reaches 100 |

## End-to-end trace

- `repair_machine` (order 46): validates machine, gain (>0), pending-repair
  guard, vendor; resolves yard worker/parts; builds one `machineRepairQuote`
  record; posts a once-keyed ledger entry (`repairs` debit, `cash` credit,
  `inventory` credit for yard parts); sets `outOfService` + `readyTick`; room
  for resume list.
- `machineRepairQuote` is also the source for the breakdown readiness and for
  the maintenance quote, so all three paths price the same condition-gain job.
- `repair_structure` (order 46.5): finds the last completed construct order for
  the structure, checks the construct machine is delivered and serviceable and
  its catalog capability includes `construct`, then applies a gain (≤25),
  recomputes resale via `applyStructureConditionWrite`, scales remaining storm
  damage, and posts the repair cost; full repair clears linked storage failure.
- `assertStateInvariants` is called inside `repair_machine` after state build.
- Night storage shrink (`market-system.ts`) multiplies spoilage by
  `failedStorageSpoilageFactor`, so a failed bin/silo charges the +0.25 step.

## Distinction

`repair_machine` fixes the loader and returns it to service; `repair_structure`
is the paid completion consumer of a loader construct job and never runs without
a completed bound order. The structure path is the loader's output, not a
building-management simulation.

