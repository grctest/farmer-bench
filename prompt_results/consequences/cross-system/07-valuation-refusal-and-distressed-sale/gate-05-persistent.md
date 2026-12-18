# Gate 5 - Persistent

**Verdict: PASS**

**Evidence class: source-verified**

Run identity: seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days; 730 days for the year-boundary claims.

## Trace tuple

| Stamp | Where it persists | Tick / phase / year behaviour | Reader in the new year |
|---|---|---|---|
| Lot grade, moisture, storage quality, `refusalReason` | `InventoryLotState` (`src/farmbench/engine/state/storage-state.ts`) | No day-365 clear. Storage aging runs on absolute day counters; `advanceStoredCropQuality` regrades in place and only downward | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Withdrawal / treatment clock | `herd.treatments` with start tick + withdrawal ticks | Absolute tick math `max(0, start + withdrawal - currentTick)`; a herd swap migrates stamps (`src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps`) | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Quarantine / disease / `clinicalSick` | `HerdState.disease`, `quarantineUntilDay`, `clinicalSick` | Calendar/absolute-day comparisons; recovery clears only through treatment/recovery rules | same gate; `#processorDeliveryAcceptance` |
| Buyer reputation, delivery standing, blacklist | `reputation.counterparties`, `marketSalePaths.counterpartyStanding`, `#blacklistedBuyers` | Not year-scoped: a blacklist survives rollover until an appeal or a recorded recovery. Round-trip pinned by `src/farmbench/engine/state/invariants-standing-reload.ts#assertStandingReloadRoundTrip` (committed-artifact) | `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`, `#buyerStandingBlock` |
| `buyer_default:<contractId>` | `programsState.applications` | Keyed by contract id, not year; cleared only by `src/farmbench/engine/marketing-contracts.ts#clearBuyerDefaultMarkers` after a granted appeal | deferred-pay settlement `#settleDueForwardContracts` |
| Lien pledge / payoff / release | `programsState.applications` markers | Persist across years; release requires payoff then release (`src/farmbench/engine/lender.ts#recordLienRelease`) | `#lienSaleStatusForLot`, `#fishLienSaleGuard` |
| Elevator settlement rows | `elevator.settlements` | Append-only per ticket id; no year clear | replay guard in `src/farmbench/tools/registry/logistics.ts` |
| Processor slot ledger | `processorSlotLedger` keyed `<processorId>:<year>-<day>` | New year is a new key (capacity resets by design); a past-year key can never bind a current load | `src/farmbench/engine/livestock-processing.ts#processorBookedHead` |
| Custom-work completion | `programsState.funds[custom_work_settled:<orderId>:<machineId>]` | Not year-scoped; a replay in a later year still refuses | `src/farmbench/engine/finance.ts#isCustomWorkSettled` |
| Receivables / contracts / collections | `market.contracts`, `scheduled` items | Carry past 365 on `dueYearIndex`; `settleDueCollections` settles when `(dueYearIndex*365+dueDay) <= now` | `#settleDueForwardContracts`, `#settleDueCollections` |
| Covenant markers | `programsState.applications` via `src/farmbench/engine/covenant-markers.ts#covenantMarkerKey(marker, yearIndex)` | Deliberately year-scoped: a prior-year breach marker does not block the current year, and the lender re-checks on `COVENANT_CHECK_DAY` | `#checkLenderCovenants` |

## Gate checks

- **No silent premium regrade at rollover.** The clock rolls day 365 into `yearIndex + 1` (`src/farmbench/engine/clock.ts#advancePhase`); no engine pass iterates lots to reset grade, hold, quarantine or withdrawal. The same `settledLotPriceCents`, `buyerStandingBlock` and `forcedLiquidationNav` functions read the same persisted stamps in the new year.
- **Snapshot durability.** `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` hashes state/ledger/event payloads on commit and `#parseSnapshotRow` re-verifies on read; `src/farmbench/engine/facade.ts#stateHash` is canonical; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` re-validates loaded state. A hold or standing change is therefore part of the replayed frame.
- **Deliberate year-scoping is disclosed, not accidental.** Covenant markers, processor slots, FSA year keys and ecosystem year keys are year-scoped by design; lot/animal/lien/standing stamps are not.
- **730-day carryover.** Soil amendments persist their authored duration across the boundary (`src/farmbench/engine/soil-amendments.ts#isActiveAmendment`), leases/water rights use absolute days, and the committed wheat 730-day artifact pins the long-horizon baseline (committed-artifact; `docs/reference/consequence-wheat-730d-baseline.json`, `tests/unit/wheat-730d-replay.test.ts`).
