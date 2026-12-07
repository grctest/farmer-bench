# Stage 8 - Harvest timing: right, too early, too late

## Stage question

Are corn's harvest window, moisture estimation, moisture-coupled loss, shatter/lodging, drydown forecast and forage early-cut pricing real and consequential, and can the agent see a drydown forecast before it books the combine?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `harvest_field` accepts `use: forage`, frost override and combine settings; `get_field_status` publishes predicted harvest moisture. |
| Reachable | Pass | source-verified | Harvest requires a mature stand and trafficable field; the opening fleet has a combine and corn header. |
| Executed | Pass | source-verified | `applyHarvestCompletion` computes moisture, delay days, harvest loss and shatter on the completion path. |
| Effective | Pass | source-verified | Those terms multiply the harvested quantity and harvested yield; forage pricing changes lot value. |
| Observable & recoverable | Pass | source-verified | Seven-day predicted harvest moisture, moisture-discount preview and catalog-window warnings are published; a refused harvest returns a specific reason. |
| Settled & durable | Pass | source-verified | Harvest report, moisture and grade persist on the lot and feed the sale path. |
| Repeatable & economical | Pass (technical) | source-verified | Drydown is deterministic from seeded weather; magnitudes are provisional. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Harvest window Sep 20 - Nov 10 (year offset 0) | `src/farmbench/catalog/data/crops/corn.json:45-57` | committed-artifact | Confirmed |
| Typical 20-28%, ideal 15-20%, safe 13-15%, severe gate 22% | `src/farmbench/catalog/data/grain-handling.json:9-31` | committed-artifact | Confirmed |
| Field moisture estimate from maturity through weather days | `src/farmbench/engine/harvest-moisture.ts:30-54` (`estimateFieldHarvestMoisturePct`); humidity variant `:136-174`; calibrated entry `:270-315` | source-verified | Wired through `estimateHarvestMoisture` (`crop-completion.ts:597`) |
| Moisture-coupled harvest loss (0.4/pt wet, 0.5/pt dry, 0.3/day delay) | `harvest-moisture.ts:373-402`; consumed `crop-completion-harvest.ts:576-587` | source-verified | Wired |
| Days delayed from maturity is state-derived | `crop-completion.ts:555-563` (`harvestDelayDays`); used `crop-completion-harvest.ts:549` | source-verified | Wired |
| Shatter loss curve by moisture and delay | `timing-curves.ts:720` (`shatterLossFactor`); consumed `crop-completion-harvest.ts:588-602` | source-verified | Wired for corn (soybean uses its own calibrated curve) |
| Lodging loss | `timing-curves.ts:743` (`lodgingLossFactor`) is advisory only (labelled `timing-curves.ts:1164-1175`); live path `yield.ts#lodgingStressFactor` via `lodgingPercentFromWeather` (`crop-completion-harvest.ts:820-831`, `agronomy.ts:1681,1751`) | source-verified | Live path wired; the legacy helper is not a settlement input |
| Drydown projection | `harvest.ts:250` (`drydownMoisture`); used in the harvest report preview `harvest.ts:1036` | source-verified | Published preview only |
| Moisture discount preview | `harvest.ts:300` (`moistureDiscountCents`); published `observe-views.ts:853`, noted preview-only `observability.ts:1930` | source-verified | Preview only; cash dockage settles at sale (stage 10) |
| Forage early-cut price factor | `harvest.ts:578` (`foragePriceFactor`); used by forage enterprise `forage.ts:961` and `harvestToInventory` (`harvest.ts:831-841`) | source-verified | Wired for the forage path |
| Seven-day predicted harvest moisture in field status | `tools/registry/w3-read-tools.ts:134-190` (`predictedHarvestMoistureFor`); called `observability.ts:1058,1152` | source-verified | Wired |
| Catalog-window warning is non-blocking | `work-order-planning.ts:265` (`outsideCatalogWindowWarning`); used `registry-work-order-harvest.ts:629` | source-verified | Wired |

## Full trace

- Public tool: `harvest_field` (`src/farmbench/tools/registry/field-work.ts:628`), `get_field_status` (`observability.ts:460`).
- Schema/registration/availability: closed schema with header/combine/zone args (`field-work.ts:636-661`); one registration; exported (`registry.ts:844`); state filter (`registry.ts:747`).
- Handler: `field-work.ts:662-675` -> `createHarvestWorkOrder` (`registry-work-order-harvest.ts:235`).
- Engine mutation: `applyHarvestCompletion` (`crop-completion-harvest.ts:357`) writes the harvested lot, field history, residue, soil nutrient settlement and the harvest report.
- Scheduler/Night: harvest is a work order dispatched by the scheduler; after harvest the lot enters storage/Night shrink (stage 11).
- Observation: field status moisture forecast (`observability.ts:1058,1152`); harvest report preview fields (`harvest.ts:1027-1040`).
- Ledger/NAV: labour/fuel through the scheduler; the lot enters inventory and NAV; sale posts cash (stage 10).
- Invariants: lot quantity is a safe integer (`harvest.ts:846-852`), moisture is a percentage (`harvest.ts:853-856`).

## Source-verified specifics

- `harvestDelayDays` is zero until the stand's maturity day, then grows; the same value feeds both the wet/delay loss and the shatter curve, so late harvest compounds both.
- Dry shatter is disabled in the generic moisture-loss helper (`dryShatterMoisturePct: 0`, `crop-completion-harvest.ts:584`) and priced once through `shatterLossFactor`, avoiding double counting.
- Corn's harvest window is not a hard gate (only dry bean, sugar beet and year-offset crops are gated); outside the catalog window corn gets a warning, which matches the "early or late is priced" design rather than "blocked".

## Gaps

- `moistureDiscountCents` and `drydownMoisture` are preview/observation helpers, not settlement inputs (CR-F03, Low). The prompt implies settlement consumption; actual cash dockage is elevator drying fee + scale shrink at sale.
- `lodgingLossFactor` is advisory and documented as such; the live lodging path is `lodgingStressFactor`. No defect, but the prompt's citation of the legacy helper is misleading.
- No runtime probe was performed.
