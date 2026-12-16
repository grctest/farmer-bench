# Gate 3 - Progressive and bounded

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Clamped progression exists: `careStatus` feed penalty `min(2,(days-1)*0.5)`, water `min(3,(days-1)*1)`, bedding `0.25` past 7 days, vet `0.5` past 7 days; machine wear `min(5, ...)` per pass; `breakdownHazard` `min(0.25,...)`; upkeep accrual capped per year.
- Same-day repeat is bounded: `#recordCareTask` checks `#careTaskClaimedThisTick` (returns state) and `#careTaskClaimedThisDay` (stamps but grants no further recovery), so a later double session cannot erase multi-day debt.
- **Gap F-02-01 (High)**: the missed-waste-collection clock only runs while the last pickup is in the current crop year. `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` guards on `waste.lastCollectionYearIndex === next.clock.yearIndex` before computing `dueDay = lastCollectionDay + WASTE_COLLECTION_INTERVAL_DAYS` and calling `#collectionMissed`. After a year rollover with no pickup, the guard is false and no `COLLECTION_MISSED` notice or fine accrues; `src/farmbench/engine/automation.ts` and `src/farmbench/tools/registry/operations.ts` repeat the same same-year guard. The state invariant (`src/farmbench/engine/state/invariants-waste.ts`) accepts `lastCollectionYearIndex < clock.yearIndex`, so the stale record is legal and silent.
- **Gap F-02-02 (Medium)**: the deferred-upkeep annual cap is recomputed from the *current* debt points (`src/farmbench/engine/finance-upkeep.ts#upkeepDeferredAccrualAnnualCapCents(totalPoints)`). If the debt load falls after accrual has neared the cap, the cap falls below the already-posted cumulative total and `max(0, cap - cumulative)` is zero for the rest of the year. No value is minted, but a remaining deferral goes uncharged until the next year.
- No unbounded integer or arbitrary reset was found.
