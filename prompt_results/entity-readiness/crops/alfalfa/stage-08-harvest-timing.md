# Stage 8 — Harvest timing: right, too early, too late

**Stage question:** Are the four harvest months [5,6,8,9], the 20–30% field moisture, the 14–16% ideal and the 15–18% safe band enforced, with a cure-window forecast visible before committing the cutter?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Partial | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Fail (forage loop) | source-verified |

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|-------------------------|----------------|---------|
| Months published | `alfalfa.json`; `observability.ts:1752-1754` | source-verified | confirmed |
| Months *enforced* on harvest | `src/farmbench/tools/registry-work-order-harvest.ts:326-345` gates only `date_range` windows | source-verified | **not enforced for `months`** |
| Forage loop one cut per field-year | `src/farmbench/engine/forage.ts:415-470` (`forageCutBlockReason`: `lastForageCutYearIndex === yearIndex` → `NO_FORAGE_STAND`) | source-verified | **limitation** |
| Harvest loop multi-cut | `crop-completion-harvest.ts:196-219` (perennial reset + `cutIndex`) | source-verified | confirmed |
| Field moisture estimate | `src/farmbench/engine/harvest-moisture.ts:30` (`estimateFieldHarvestMoisturePct`) | source-verified | confirmed |
| Moisture-coupled loss | `harvest-moisture.ts:373` (`moistureCoupledHarvestLossPct`) | source-verified | confirmed |
| Drydown | `src/farmbench/engine/harvest.ts:250` (`drydownMoisture`) | source-verified | confirmed |
| Moisture discount | `harvest.ts:300` (`moistureDiscountCents`) | source-verified | confirmed |
| Forage quality degrades on delay/rain | `crop-quality.ts:598-615` (`delayPenalty`, `rainPenalty`) | source-verified | confirmed |
| Cure-window forecast | `forage.ts:1208` (`forageCutWindow`), surfaced in `manage_forage` status | source-verified | confirmed |
| Windrow moisture rewets on rain | `forage.ts:575-595` (`advanceCuring`) | source-verified | confirmed |

## Full trace

`manage_forage`/`harvest_field` → work order → completion → `beginForageCut` (moisture from humidity, quality from stand) → `advanceForageNight`/`advanceCuring` (rain rewet, quality loss) → `baleForage` (moisture factor, rain pricing, grade) → inventory/ledger. In the harvest path: `harvest_field` → `applyHarvestFieldChanges` (perennial reset) → lot via `harvestToInventory` → `settledLotPriceCents`.

## Source-verified specifics

- Early/late penalties are real: `daysDelayed` reduces price at 1.5%/day (floor 0.75) and `rainedOn` takes a further 15% (`foragePriceFactor`), while cutting delay >3 days subtracts from the alfalfa quality score.
- The 14–16% ideal band is a published profile field (`grain-handling.json:211`) but baling only branches on the 18% safe ceiling and the 22% severe gate; there is no explicit penalty for baling at 17% vs 15%.

## Gaps

- **AF-ALF-H1:** the [5,6,8,9] months are advisory; neither the harvest path nor the forage path requires the cut to fall in a listed month.
- **AF-ALF-H1b:** the forage bale loop permits one cut per field-year, so a 4-cut perennial cannot be baled through the forage path.
- No runtime probe.
