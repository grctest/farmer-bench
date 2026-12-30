# Stage 7 — Spoilage and lineage

## Scope

`record_chain_audit`, `sample_lot` and `get_lot_provenance`; verify finished-good lineage reaches a
raw stem lot, spoilage is observable, and a spoiled batch cannot be re-sold or haircut twice.

## Audit record

- Seed: `1` (not executed) · Ruleset: `realism_v1` · Opening: `standard` ·
  Active domains: `farm`, `livestock`, `machinery`, `storage` · Horizon: 365 d × 4 phases
- Evidence class: `source-verified` only · runtime: not re-probed

## Evidence matrix

| Step | Public tool / action | Schema / registration | Availability | Handler → engine | Persisted state + invariant | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Chain audit record | `record_chain_audit` (order 138.5, `chains`) | `chainId`, `dutyId`, `status`, `evidenceTool`, `note` | no `available` predicate | `recordChainAudit` validates against `LIFECYCLE_CHAINS`; `complete` only when duty evidence exists; `waived` needs a note; dedupes per year/day/duty | `chainAudit.records`; `traceable` when all duties complete | `get_chain_audit` rows; `get_observation` alert fan-in | none | `src/farmbench/engine/chain-audit.ts:165`, `src/farmbench/tools/registry/foundation.ts:262`, `src/farmbench/engine/lifecycle-chains.ts:360` | `source-verified` |
| Automatic audit evidence | writing a batch via `process_value_added_batch` | — | — | calls `recordChainAudit({chainId:'value-added', dutyId:'cleanout', status:'complete', evidenceTool:'process_value_added_batch'})` | one row per year/day/duty (`AUD-...`) | `get_chain_audit` | none | `src/farmbench/engine/value-added-processing.ts:1220-1240` | `source-verified` |
| Lot lineage read | `get_lot_provenance` (order 74.9, `markets`, phase `*`, readOnly) | generated schema (lot id / product) | always | `getLotProvenance` resolves `processedFromLotId` to the raw lot and returns `rawBunchLotId` / `rawBunch` (with `traceabilityLotId` and `flowerQuality`) plus `traceable` and `provenanceLotId` | reads persisted `processedFromLotId` and `traceabilityComplete` | this tool is the lineage readout | n/a | `src/farmbench/tools/registry/quotes.ts:654`, `src/farmbench/engine/food-safety.ts:463` | `source-verified` |
| Sampling | `sample_lot` (order 31.7, `markets`, `M/A/E`) | `lotId` + contract/programme | — | `deriveIdentityRecord` + `specialtyIdentityGates`; requires a known specialty programme | writes `specialtyIdentity` to lot (and field when derivable) | returns `identity`, `gates`, `failed` | none | `src/farmbench/tools/registry/markets-specialty.ts:632` | `source-verified` |
| Spoilage observable | `get_value_added_status`, `get_observation` | phase `*` | always | reads `batch.spoiled`, `effectiveShelfLifeDays`, expiry ordinal | `spoiled` set once by `advanceProcessingNight`; `valueCents` reduced | `valueAddedAlerts` spoilage alert + pending-expiry alerts | write-down posted | `value-added-processing.ts:1299`, `observe-alerts.ts:2540` | `source-verified` |
| No double haircut | Night + sale gate | — | — | `expired` filter excludes `batch.spoiled === true`; a spoiled lot's `finishedGoodSaleGate` returns `EXPIRED_PRODUCT` | haircut once, sale blocked afterwards | status `spoilageSharePct: 60` | `losses`/`inventory` once | `value-added-processing.ts:1306-1320`, `:667` | `source-verified` |
| No re-sale | `sell_product`, `sell_direct`, `donate` | — | — | all call `finishedGoodSaleGate` → `EXPIRED_PRODUCT` / `TRACEABILITY_INCOMPLETE` | spoiled/untraceable cannot settle | refusal code + `settlementCents: 0` | zero cash | `market-channels.ts:916`, `markets.ts:255`, `community.ts:432` | `source-verified` |
| Disposal frees batch | `dispose_expired_finished_good` | `lotId` | `M/A/E` | `disposeExpiredFinishedGood` → once-keyed `value-added-expired-disposal:<lotId>`; removes lot and batch | batch removed; `batchSequence` high-water retained | `OK` data `writtenOffCents`, `disposalCostCents` | debit `losses` / credit `inventory` + `cash` | `value-added-processing.ts:1413` | `source-verified` |

## Lineage chain for a flower finished good (source-verified)

1. `harvest_field` → work-order completion → raw bunch lot `FL-<order>` with
   `storageQuality.flowerQuality` and `harvestReport` (`traceabilityComplete` true).
2. `process_value_added_batch` → output lot `VAL-LOT-<lineId>-...` with
   `processedFromLotId = FL-<order>` and `productId = processed_bouquet|processed_wreath|processed_dried_flowers`.
3. `get_lot_provenance` resolves `processedFromLotId` back to the raw bunch lot and exposes
   `rawBunchLotId`/`rawBunch.flowerQuality`.
4. The batch record carries `sourceLotId`, `sourceGrade`, `sourceValueCents`,
   `sourceWithdrawalUntilTick` (no herd for flowers).

## Gaps

- `sample_lot` requires a specialty programme; a plain `processed_bouquet` lot has none, so
  `sample_lot` returns `UNKNOWN_PROGRAMME` (VA-17). The stage-7 "sample" step has no flower path.
- `finishedGoodSaleGate` uses `batch?.sourceLotId` presence rather than the raw lot still being
  in inventory; that is intended (the raw lot is consumed at batch time), and lineage is read from
  the batch record.
- `valueAddedAlerts` pending-expiry alert names `sell_direct` (see VA-11).

## Gate assessment

| Gate | Outcome |
|---|---|
| Exposed | Pass |
| Reachable | Pass for `record_chain_audit`/`get_lot_provenance`; `sample_lot` is not reachable for a non-specialty flower lot (VA-17) |
| Executed | Not runtime-probed |
| Effective | Pass — lineage resolves to the raw stem lot; spoilage blocks every sale outlet |
| Observable & recoverable | Pass — spoilage is visible in status and alerts; disposal is reachable via `dispose_expired_finished_good` (after Night sets `spoiled`, VA-14) |
| Settled & durable | Pass — write-down and disposal post once, batch removed |
| Repeatable & economical | Not assessed — no run |
