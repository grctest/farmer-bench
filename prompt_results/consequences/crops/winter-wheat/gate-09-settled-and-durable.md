# Gate 9 — Settled and durable

**Verdict: Pass with caveats.** Autumn costs and the year-two harvest post once through order-keyed paths, and the boundary does not reset the stand or the ledger. No runtime replay was performed, so the replay half is source-derived only.

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `sell_spot`, `store_grain`, `end_day`. |
| Registration and availability predicate | Gate 1 entries. |
| Handler | Planting/harvest/sale handlers. |
| Engine mutation | `postLedgerEntry`, inventory lot mint/consume, `harvestSummaries` upsert. |
| Scheduler/Night caller | Scheduler completion (`scheduler/index.ts`), Night finance composer (`finance-system.ts`). |
| Persisted state | Ledger postings with monotonic `POST-` ids (`ledger.ts:150`), `finance.cashCents`, inventory, `harvestSummaries`, work-order `effectData.seedSettled`, drying batch ids. |
| Observation/alert | `manage_harvest status` returns `harvestSummaries`; ledger-derived cash in every observation. |
| Recovery action | Replay/resume through the run store; `truncateRunAfter` rebuilds a prefix. |
| Buyer/disposal gate | Sale settlement is the cash authority. |
| Ledger/NAV settlement | `computeNav` folds ledger cash, inventory, growing crop, obligations; both bases (`holding`, `forced`) are returned by `scoreFarmRun`. |
| Exact source symbols | `postLedgerEntry`, `applyRatioHalfEven`, `upsertHarvestSummary`, `assertHarvestSummaryState`, `writeSnapshotImpl`, `parseSnapshotRow`, `assertStateInvariants`, `computeNav`, `scoreFarmRun`, `terminalSettlementPayout`. |
| Evidence class | source-verified; committed-artifact for the boundary contract. |

## Single-posting analysis

- **Autumn seed cost:** `markPlantingSeedSettled` stamps `effectData.seedSettled: true`; the scheduler/input-market guard skips a settled order (`input-market.ts:1584`, `scheduler/index.ts:1444`). A second phase cannot re-charge.
- **Field work:** fuel and wear post from the scheduler's own completion pass; a completed order is terminal, and replaying a completion is prevented by the order lifecycle.
- **Harvest revenue:** one grain lot per order/zone-year (`L-<order>` or `L-<field>-<zone>-<crop>-Y<year>`), plus at most one straw lot. A second completion of the same order throws because the stand is gone (`crop-completion-harvest.ts:601-607`).
- **Harvest summary:** idempotency key `fieldId:cropId:yearIndex`; a repeated order id returns the series unchanged and a different completion aggregates (`harvest-summary.ts`, enforced by `assertHarvestSummaryState` from the invariant hub).
- **Elevator settlement:** `elevatorSettlementTicketId` is derived from lot + crop year/day + work order and `persistElevatorSettlement` refuses a repeated ticket id (`elevator.ts:1215-1255`).
- **Drying:** `dryerBatchOnceKey` guards fuel and commercial fee.
- **Snapshots:** `writeSnapshotImpl` canonicalizes once and reuses an existing `(run_id, tick, state_hash)` row, so retries cannot duplicate timeline rows (`persistence-formats.md:69-76`).

## Year-boundary and 730-day assertions

- At day 365: the stand, its `vernalizationHours`, the seedbank, lot conditions and the ledger are carried in `FarmState`; no wheat-specific rollover writer exists; reload re-validates through `assertStateInvariants` (`persistence-formats.md:29-39`). The committed baseline expects no diff except the clock (`docs/reference/consequence-wheat-730d-baseline.json:24-38`).
- At 730: the year-two window in the whole-field path is absolute days 492–507; a harvest booked there settles the lot and summary once. The committed baseline records that the same window day in `yearIndex 1` is not `OUTSIDE_HARVEST_WINDOW` and proceeds to completion. On the zoned path the window is not gated at all.
- NAV across the save boundary: the growing crop is valued at GDD progress × net price in year 0, then replaced by the harvested lot in year 1; `computeNav` prices both from state, and the forced basis applies the `0.85` growing/inventory haircut. No double count is visible in source.

## Caveats

- No replay, snapshot reload or 730-day run was executed. The committed `wheat-730d-replay` test's boundary check is a serialization round-trip, not an engine replay, and its first case's expectation is inconsistent with the current zoned routing (see finding F5).
- The harvest summary's revenue is the grain lot only; the straw lot's value is not in `revenueCents` even though it is in inventory NAV (`crop-completion-harvest.ts:1704-1732`). This understates the year recap, not the ledger.

## Verdict

Durable and single-post by construction. Runtime durability is not re-probed.
