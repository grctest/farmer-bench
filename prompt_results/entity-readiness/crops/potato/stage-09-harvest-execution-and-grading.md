# Stage 09 - Harvest execution and quality grading (potato)

**Stage question:** Does a potato harvest require the crop-scoped harvester, grade bruise/stone damage into US No.1/US No.2/sample, persist cwt yield and grade on the lot, and roll back a rejected order rather than mint a lot?

**Evidence class:** source-verified. Runtime: not re-probed.

## Seven gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `harvest_field`. |
| Reachable | Pass | source-verified | Harvester must be bound. |
| Executed | Pass | source-verified | Completion handler settles. |
| Effective | Pass | source-verified | Grade/value/quantity from persisted truth. |
| Observable & recoverable | Pass | source-verified | Rejection codes; lot not minted on failure. |
| Settled & durable | Pass | source-verified | Lot grade persists. |
| Repeatable & economical | Partial | source-verified | No executed season. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Crop-scoped harvester required | `equipment.json:864-893`; `headerCoversCrop` at `registry-work-order-harvest.ts:424,806` | source-verified | confirmed |
| Harvest overlay grades potato | `crop-quality.ts#harvestQualityOverlay` potato branch `913-950`; called `crop-completion-harvest.ts:667` | source-verified | confirmed |
| Bruise from stone + wrong digger | `crop-quality.ts:855-871`; `harvest.ts:868-880` | source-verified | confirmed |
| Bruise caps grade | `crop-quality.ts:929-942` (>=25 sample, >=10 US No.2) | source-verified | confirmed |
| Cure drives grade | `crop-quality.ts#potatoCureOutcome` `135-200` | source-verified | confirmed |
| cwt quantity persisted | `crop-completion-harvest.ts:1331` `unit: stand.yieldUnit` (cwt); `harvest.ts#harvestToInventory` rounds to integer |
| Grade persisted on lot | `crop-completion-harvest.ts:1300-1320` `grade: worstGrade([...])` |
| Nutrient export reconciles | `crop-nutrients.ts#settleCropNutrientsAtHarvest` capped by pool | source-verified | confirmed |
| Rejected order rolls back | harvest order validation before lot mint; effect keyed by order id | source-verified | confirmed (source path) |

## End-to-end trace

1. **Tool** - `harvest_field`.
2. **Schema** - field/machine/settings.
3. **Handler** - `createHarvestWorkOrder`, then activation binds.
4. **Engine mutation** - `harvestQualityOverlay` -> `harvestToInventory` -> lot with grade/value/quantity.
5. **Scheduler/Night** - order settlement; nutrient export settle.
6. **Observation** - lot appears in inventory with grade.
7. **Ledger/NAV** - harvest cost; inventory value.
8. **Invariants** - integer cwt quantity, safe-integer value.

## Source-verified specifics

- Potato value factor is `clamp(0.75 + storability*0.25, 0.8, 1)` (`crop-quality.ts:937`), so a poor cure visibly cuts per-unit value.
- Storability is 0.45-0.95 and 30-day loss is `clamp((1-storability)*30, 1, 12)` (`crop-quality.ts:177`), matching the prompt's 1-12%.
- A non-scoped digger adds 8 bruise points on top of a 2 + stone/2 base (`crop-quality.ts:861-869`).

## Gaps

- No probe that a rejected harvest leaves inventory unchanged.
- Rock ingestion downtime (`harvest.ts#rockIngestionOutcome`) is shared with grain; not potato-specific but applies to a stone-heavy lift.
- **NEW-01 (High, enhancement pass):** the zoned harvest path (`crop-zones.ts#harvestZone`, `crop-zone-commit.ts:488-512`) bypasses this entire grading chain and mints a bushel grain lot with no potato cure/storability record, so the "Fully functional (technical)" verdict above holds only for the whole-field path.
