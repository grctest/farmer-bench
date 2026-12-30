# Stage 5 — Shelf life and packaging

## Scope

`advanceProcessingNight` through the owner-only Night pass, `SHELF_LIFE_SPOILAGE_SHARE`,
`POSTHARVEST_GRADED_SHELF_LIFE_DAYS` and `get_value_added_status`; verify dated shelf life,
one-time expiry haircut, and that packaging has a live state effect rather than a label.

## Audit record

- Seed: `1` (not executed) · Ruleset: `realism_v1` · Opening: `standard` ·
  Active domains: `farm`, `livestock`, `machinery`, `storage` · Horizon: 365 d × 4 phases
- Evidence class: `source-verified` only · runtime: not re-probed

## Evidence matrix

| Step | Public tool / action | Schema / registration | Availability | Handler → engine | Night caller | Persisted state + invariant | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Night pass | clock (`end_phase` to Night) → `advanceProcessingNight` | dispatcher-only clock | Night phase | recomputes effective shelf life per batch, finds unspoiled batches past expiry, writes down 60% | `runNightDomainPasses` calls it for both owner-only (`state.labour === undefined`) and hired-labour paths | `batch.spoiled` flips true once; `valueCents` reduced by `SHELF_LIFE_SPOILAGE_SHARE` (0.6) | `VALUE_ADDED_EXPIRY_DEADLINE` / `VALUE_ADDED_BATCH_EXPIRED` notices + depth-wall mirror | `postLedgerEntry` debit `losses` / credit `inventory` (cash-neutral) | `src/farmbench/engine/value-added-processing.ts:1299`, `src/farmbench/engine/labor-system.ts:551,565,665,1211` | `source-verified` |
| Dated shelf life | `get_value_added_status` | phase `*` | always | computes `effectiveShelfLifeDays`, `ageDays`, `shelfLifeRemainingDays`, `spoilageSharePct` | — | reads `producedYearIndex`/`producedDay`/`shelfLifeDays` | publishes per batch and per finished lot | n/a | `value-added-processing.ts:633` `effectiveShelfLifeDays`, `:1299` | `source-verified` |
| Expiry warning window | `valueAddedAlerts` | observation fan-in | every observation | raises alerts when `daysToExpiry` in 0..7 | — | reads persisted batches only | alert with `deadlineDay`, `enablingTool: 'sell_direct'` | none | `src/farmbench/engine/observe-alerts.ts:2537` `VALUE_ADDED_PENDING_EXPIRY_DAYS`, `:2540` | `source-verified` |
| One-time haircut | — | — | — | `expired` filter excludes `batch.spoiled`; second Night sees no expired batch and no write-down | Night | `spoiled` is monotone; `spoilageSharePct` 60 | spoilage alert | `losses`/`inventory` posting once | `value-added-processing.ts:1306-1320` | `source-verified` |
| Post-harvest graded life | `get_postharvest_status` / `advancePostharvestNight` | phase `*` | owned post-harvest line | `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7`; `advancePostharvestNight` writes down once and sets `gradedSpoiled` | `labor-system.ts:567` | graded lot stamps + `gradedSpoiled`; invariant validates stamps | `postharvestAlerts` names `dispose_expired_finished_good` | `losses`/`inventory` write-down | `src/farmbench/engine/postharvest.ts:200`, `:759`, `:2803` (alerts) | `source-verified` |
| Disposal | `dispose_expired_finished_good` (order 146.3, `markets`, `M/A/E`) | `lotId` / `lot_id` | any phase `M/A/E` | routes graded ids to `disposeExpiredGradedLot` and processed lots to `disposeExpiredFinishedGood` | — | requires `batch.spoiled === true` for processed (see VA-14); removes lot + batch; once-keyed posting | status `spoiled`/`enablingTool` | debit `losses` (writtenOff + 2,500) / credit `inventory` and `cash` | `value-added-processing.ts:1413` | `source-verified` |
| Packaging | `process_value_added_batch` optional `packaged` | schema includes `packaged` | — | `packagingCostCents = round(consumedKg × 3)`; `shelfLifeDays += 7`; `batch.packagingState = {packaged:true, costCents}` | — | `packagingState` persisted on the batch; invariant validates boolean + integer cost | `get_value_added_status` exposes `packagingCostCents`/`packagingState` on raw batch; **not** in `valueAddedObservation` or `finishedLots` | cost capitalised in the one inventory/cash posting | `value-added-processing.ts:302-303`, `:1126-1140` | `source-verified` |

## Dated-shelf-life truth (source-verified)

- Processing expiry: `producedYearIndex*365 + producedDay + effectiveShelfLifeDays(batch)`;
  sale and intake gates compare `now >= expiry` (`finishedGoodSaleGate`).
- `effectiveShelfLifeDays = round(shelfLifeDays × finishedShelfLifeMultiplier)`. The multiplier
  reads `lot.storageStructureId` → `structure.holdingTempC` (1.5× ≤7 °C, 1.2× ≤12 °C, 0.75× ≥21 °C,
  1× failed/absent). **No public path stamps `storageStructureId` on a `processed_*` lot**
  (`processValueAddedBatch` does not stamp it; `store_grain` and `manage_storage move` require a
  bushel-capacity structure; `hold_flowers` requires `unit === 'bunch'`), so the cold-chain
  extension is unreachable → **VA-12**.
- `SHELF_LIFE_SPOILAGE_SHARE = 0.6` write-down is one-time, cash-neutral, and the sale gates block
  a spoiled lot on every outlet (`finishedGoodSaleGate`).

## Packaging status (finding VA-04)

- **Live effect**: yes — `packaged` adds 7 days to shelf life and 3 c/kg to processing cost, and
  persists `packagingState`.
- **Missing state**: no packaging material/inventory, no catalog packaging product, no
  per-product packaging rule, and the packaged flag is not surfaced in
  `valueAddedObservation`/`finishedLots` (only via `get_value_added_status` raw batch spread).
  A `packaged` finished lot is otherwise identical to an unpackaged one.
- Fix location: `src/farmbench/engine/value-added-processing.ts` (`PROCESSING_LINES`,
  `processValueAddedBatch`, `ValueAddedState`) and
  `src/farmbench/engine/observe-alerts.ts#valueAddedObservation`.

## Gate assessment

| Gate | Outcome |
|---|---|
| Exposed | Pass — `advanceProcessingNight` has a Night caller; status readout is always visible |
| Reachable | Pass for expiry/haircut/disposal; Partial for cold-chain shelf-life extension (VA-12) |
| Executed | Not runtime-probed |
| Effective | Pass for dated expiry + one-time haircut; Partial for packaging (flag-only, VA-04) |
| Observable & recoverable | Pass — expiry deadline and spoilage alerts, `enablingTool` present; disposal precondition timing gap (VA-14) |
| Settled & durable | Pass — write-down posts once and survives ticks; `spoiled` monotone |
| Repeatable & economical | Not assessed — no run |
