# Stage 05 - Multi-year maturation and the bearing gate

Verdict: **Fully functional**. Strawberry is the one perennial that can bear and sell inside a 365-day run: `bearingAgeYears = 1`, so age 1 satisfies the gate, while the establishment-day guard prevents a same-day harvest. Its yield/price remain explicitly provisional.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `harvest_perennial_block` (`registry/perennial-blocks.ts:337`), `M/A/E`; `get_perennial_profiles` and `get_perennial_status` expose bearing age, years-to-bearing and the provisional disclosure (`:473-501`, `:536-547`). |
| Reachable | pass | Establish day 1, harvest day 2 or later in the same crop year; no bearing-age wait. |
| Executed | pass | `harvestBlock` computes `age = yearIndex - establishedYearIndex + 1` and rejects only while `age < bearingAgeYears` (`perennial-blocks.ts:986-987`); same-year establishment-day guard (`:988-993`). |
| Effective | pass | Strawberry bearing age 1 (`:191`); horizon 1 (`:111`); view `yearsToBearing = 0`, `bearsWithinHorizon = true` at age 1 (`:1557-1559`); profiles `noMonetizationPath: false`, `inHorizonSaleOutlet: 'sell_perennial_fruit'` (`registry/perennial-blocks.ts:495-498`). |
| Observable | pass | View (`:1533-1601`); advisory labels (`observe.ts:3533-3536`); payback alert (`observe-alerts.ts:1033-1063`); provisional disclosure (`registry/perennial-blocks.ts:499-501`). |
| Settled | pass | Harvest mints the provisional lot (`perennial-blocks.ts:1060-1086`); sale settles it (`:1135-1258`). |
| Repeatable | pass | Field-level once-per-year guard (`:983-985`); removal-year guard (`:419-424`); second-year age 2 stays bearing. |

## Trace

- Gate: `harvestBlock` (`perennial-blocks.ts:986-993`).
- Profile bearing age: 1 (`:191`).
- Horizon/view: `PERENNIAL_RUN_HORIZON_YEARS` (`:111`), `perennialBlockView` (`:1557-1559`).
- Provisional: `FAST_BEARING_PERENNIAL_PROVISIONAL` (`:207-214`), haircut read from the source register (`:218-232`), applied at harvest (`:1060-1069`), lot fields (`:1078-1085`), sale echo (`:1244-1255`).
- Status: `registry/perennial-blocks.ts:536-595`.
- Profiles: `:473-509`.

## Findings

None specific to this stage. The provisional marker is real and disclosed, not advisory-only: it halves the minted lot value and travels with the lot to sale.

## Not verified

- Whether the fixed-seed run actually reaches the harvest in a real dispatcher session: **runtime not re-probed**. The gate arithmetic is source-verified.
