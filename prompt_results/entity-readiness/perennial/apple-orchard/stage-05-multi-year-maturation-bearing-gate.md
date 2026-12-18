# Stage 5 — Multi-year maturation and the bearing gate

**Result: fully functional for the gate and its disclosure; open economic caveat PA-01.** Evidence class: **source-verified** (no runtime probe; source arithmetic proves the impossibility).

Gate summary: Exposed pass · Reachable pass (the rejection is reachable and specific) · Executed pass · Effective pass (no fake harvest) · Observable pass (honest horizon disclosure) · Settled pass (no lot/cash on rejection) · Repeatable N/A in one run — see PA-01.

## Evidence matrix

| Dimension | Current source / exact symbol | Evidence class | Notes |
|---|---|---|---|
| Public tool / action + schema | `harvest_perennial_block` (`tools/registry/perennial-blocks.ts:358-421`), order 150.5, `field_work`, `M/A/E`, closed schema requires `fieldId`/`field_id`, admits `dry_run` | source-verified | Single entry |
| Registration / availability | No state prereq; phase `M/A/E` | source-verified | Rejection path is reachable |
| Handler | Owner-hour gate then `harvestBlock(state, fieldId, state.clock, context.seed)`; `DUPLICATE_LOT` mapped to `PRECONDITION_FAILED` with `reason` | source-verified | Rejection returns original `state` |
| Engine mutation | `engine/perennial-blocks.ts#harvestBlock` (`:962-1118`) computes `age = clock.yearIndex − establishedYearIndex + 1`, returns `NOT_BEARING` when `age < bearingAgeYears` | source-verified | Apple `bearingAgeYears = 4` |
| Scheduler / Night caller | Synchronous; `PERENNIAL_OWNER_HOURS.harvest = 3`; no work order | source-verified | — |
| Persisted state / invariants | `establishedYearIndex`, `establishedDay`, `lastPerennialHarvestYearIndex`, bounded `yieldHistory`; `PERENNIAL_RUN_HORIZON_YEARS = ceil(DAYS_PER_CROP_YEAR/365) = 1` | source-verified | Gate arithmetic uses the same clock as the view |
| Observation / alert | `perennialBlockView.bearsWithinHorizon = yearsToBearing <= horizonYears`; `get_perennial_profiles`: `noMonetizationPath`, `inHorizonSaleOutlet: null`; `get_perennial_status`: `paybackBeyondHorizon`, `horizonWarning`; `perennialPaybackAlerts` in observation | source-verified | Honest, not a fake harvest |
| Ledger / NAV settlement | No lot minted, no ledger post on `NOT_BEARING`; block remains a NAV structure | source-verified | — |
| Exact source symbols | `engine/perennial-blocks.ts#harvestBlock`, `#PERENNIAL_RUN_HORIZON_YEARS`, `#perennialBlockView`, `#PERENNIAL_PROFILES.apple.bearingAgeYears`; `tools/registry/perennial-blocks.ts#get_perennial_profiles`, `#get_perennial_status` | source-verified | — |

## Complete trace and the 365-day honesty result

`harvestBlock` rejects in this order: unknown field/block/product; `lastPerennialHarvestYearIndex === clock.yearIndex` (`ALREADY_HARVESTED`); `age < profile.bearingAgeYears` (`NOT_BEARING`); establishment-day guard (`clock.yearIndex === establishedYearIndex && clock.day <= establishedDay`, `NOT_BEARING`); a real yield record for the year (`ALREADY_HARVESTED`); duplicate lot id.

For an apple block established in the scored year (`establishedYearIndex = 0`), `age = 0 − 0 + 1 = 1 < 4`, so **every** in-run `harvest_perennial_block` returns `NOT_BEARING`. Since the first bearing year is `establishedYearIndex + bearingAgeYears − 1 = 3` (year index 3), no apple lot can be minted and no apple sale posted inside the 365-day run. This is **source-derived arithmetic**, not a runtime probe.

Honesty is preserved at every read:
- `get_perennial_profiles` publishes `noMonetizationPath: true` and `inHorizonSaleOutlet: null` for any profile with `bearingAgeYears > 1` (apple included).
- `get_perennial_status` computes `yearsToBearing`, `realizableValueMinusEstablishmentCostCents` and `paybackBeyondHorizon`, and emits an explicit `warning` plus a top-level `horizonWarning`.
- `perennialBlockView` publishes `horizonYears: 1` and `bearsWithinHorizon: false` for a year-1 apple block, and points `nextTool` at `prune_perennial_block`/`thin_perennial_fruit`/`end_day` rather than a guaranteed `NOT_BEARING` harvest.

The agent is therefore told it is running a capital/NAV play, not deceived by a fake harvest.

## Finding PA-01 (High, open)

The 4-year bearing horizon is a **product/economic limitation** for this entity, documented in `CHANGELOG.md:185` ("Remaining findings require ... a product decision (perennial bearing horizon)"). It is not a settlement defect: source has no fake harvest, no money mint and no misleading read. Fix/regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md#open-findings). A single seed cannot establish profitability; strawberry (`bearingAgeYears: 1`, tagged `FAST_BEARING_PERENNIAL_PROVISIONAL`) is the explicit in-horizon option and remains advisory/unverified.
