# Stage 5: Haul and compost

## Verdict

**Partially functional.** Haul freight economics and compost curing/apply path are live; compost handlers report zero direct cost (labour tracked separately) and sell_bulk_lot is not a substitute for facility inventory.

## Public surface and trace

- **Public tool / action:** manage_manure action=haul|sell|pile|turn|apply (M/A/E)
- **Exact schema / aliases:** haul/sell with kg or load; pile with facilityId + feedstockKg; turn with windrowId; apply with windrowId + fieldId.
- **Registration & availability predicate:** manureStorageToolEntries (registry/manure-storage.ts:27).
- **Handler:** haul/pile/turn/apply cases in registry/manure-storage.ts (e.g., :181 applyFinishedCompost).
- **Engine mutation:** haulManure (:586), buildCompostPile (:685), turnCompost (:743), applyFinishedCompost (:789); cured gate at :800.
- **Scheduler / Night caller:** advanceManureStorageNight cures windrows (:490+) using seeded heat rolls.
- **Persisted state & invariants:** windrows (feedstockKg, turnCount, cured, finishedKg), hauls, facility levelKg.
- **Observation / alert:** manureAlerts; apply path re-checks setback and winter gates (:805-815).
- **Ledger / NAV settlement:** applyFinishedCompost -> applySoilAmendment (soil-amendments.ts:142); haul uses MANURE_PROVISIONAL_CENTS_PER_KG / freight rate.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | One manage_manure entry for all actions (source-verified). |
| Reachable | Cured prerequisite blocks early apply (source-verified). |
| Executed | Handlers call engine; no probe (source-verified). |
| Effective | Soil amendment applied only when cured (source-verified). |
| Observable | status exposes windrows/alerts (source-verified). |
| Settled | Inventory decremented once; labour hours tracked (source-verified). |
| Repeatable | No probe (not probed). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Compost requires 3 turns and 60 cure days; finished share 0.55 | source-verified | manure-storage.ts:88-90 |
| applyFinishedCompost routes through applySoilAmendment | source-verified | manure-storage.ts:803; soil-amendments.ts:142 |
| buildCompostPile/turnCompost return costCents 0 | source-verified | manure-storage.ts:738, :782 |
| Feedstock drawdown from facility levelKg | source-verified | manure-storage.ts:726-730 |

## Notes

No proof that sell_bulk_lot lot exists for facility inventory; treat as distinct outlet.
