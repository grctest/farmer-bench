# Stage 11 — Profit, invariants and repeatability

**Verdict: Not verifiable.** Source arithmetic shows real cost and real loss
channels, and the infrastructure for invariants/second-season pressure persistence
exists, but no fixed-seed 365-day aphid season (or second season) was executed, so
neither technical repeatability nor economic viability is proven. Evidence class:
**source-verified** for structure; **not re-probed** for runtime.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed — settlement/scoring symbols | Pass | `scoring.ts#scoreFarmRun:11`, `#computeNav:13`, `#computeDetailedNav:13`; `market-sale-paths.ts#settledLotPriceCents:639`; `tick.ts#runTick:83` | source-verified |
| Reachable — cost and loss channels | Pass | Treatment `2,200¢/ac` (`pests.ts:363`, `#pestTreatmentChargeCents:295`); aphid loss via `stand.cumulativeQuality` → lot `valueCentsPerUnit` (`crop-completion-harvest.ts:1465–1469`) and payable capped by engine quote (`market-sale-paths.ts:694–698`) | source-verified |
| Executed — NAV reads persisted lots | Pass | `scoring.ts#computeNav` prices inventory once; `market-sale-paths.ts:639–660` uses lot `valueCentsPerUnit`/`settledValueFactor` | source-verified |
| Effective — scoring includes relevant assets/liabilities | Pass | `lat.md/scoring.md:13–43` documents NAV buckets, single authorities and neutral absent seams; no aphid-specific bucket is required because the effect is in inventory lot value | source-verified |
| Observable — harvest summary / NAV breakdown | Pass | `harvestSummaries` (`lat.md/crops.md:62–70`); `get_nav_breakdown` reconciliation (`lat.md/scoring.md:43`) | source-verified |
| Settled — cash posts once | Pass | Order-id keyed ledger postings (`agronomy.ts#weedCompletionCharges:781–839`; `lat.md/crop-operations.md:102`); release posts one `crop_protection`/`cash` pair (`beneficials.ts:185–197`) | source-verified |
| Durable across tick/year | Pass (static) | `tick.ts#runTick:109,117` runs summary + full invariants after every tick; `agronomy.ts:2066–2080` nightly stamp; `fieldMoaResistance` carries prior-year spray orders (`agronomy.ts:531–675`); beneficial releases winter-kill (`beneficials.ts:75–84`) | source-verified |
| Repeatable — second season | Not probed | No two-season fixed-seed run; resistance carry logic is source-present but unexercised here | source-verified (limitation) |
| Economical — profitable aphid season | Not verifiable | No treatment-cost vs yield/grade-saved counterfactual executed; generic reference profitability is not entity profitability (`lat.md/scoring.md:99–101`) | source-verified (limitation) |

## Complete trace

- **Public tool/action and schema:** `harvest_crop`, `sell_spot`/`settle_elevator`
  work orders and `get_nav_breakdown`; no caller sets sale price, lot value or NAV.
- **Registration and availability:** sale and harvest tools registered once
  (`lat.md/tool-catalog.md:76–82`); scoring runs in the `scoring` tick slot
  (`tick.ts:41`).
- **Handler:** `crop-completion-harvest.ts#applyHarvestCompletion` mints the lot
  (1407–1581) and posts harvest ledger; `market-sale-paths.ts#settledLotPriceCents`
  enforces the book-value/quote floor; `scoring.ts#scoreFarmRun` computes outcome.
- **Engine mutation:** inventory lot, cash, receivables, resistance carry and
  stand quality persist; no aphid-specific ledger account is minted.
- **Scheduler/Night caller:** `tick.ts#runTick:102–104` canonical order ends with
  finance, scoring and observation; `assertStateInvariants` (117) closes the tick.
- **Persisted state and invariants:** `field.cropQuality.settledPestProfileId`,
  `stand.cumulativeQuality`, `field.beneficials`, completed spray `effectData`,
  `inventory` lots, `ledger`, `harvestSummaries`; `state/invariants.ts#assertFieldChemicalState:701–719`,
  harvest-summary invariant (`lat.md/crops.md:70`), NAV reconciliation
  (`lat.md/scoring.md:13`).
- **Observation/alert:** NAV and harvest summaries are agent-visible; advisory
  `pestEconomics` on the lot names the wrong pressure for aphid (SA-02), so an
  agent reading the lot's economics would misjudge the season's aphid payback.
- **Ledger/NAV settlement:** `2,200¢/ac` debited on completed spray; beneficial
  release debited per acre; lot value haircut flows to payable cash and NAV once.
- **Exact source symbols:** `tick.ts#runTick:83`, `#CANONICAL_SYSTEM_ORDER:26`;
  `scoring.ts#scoreFarmRun`, `#computeNav`, `#computeDetailedNav`;
  `crop-completion-harvest.ts:1348–1398,1465–1469,1580`;
  `market-sale-paths.ts#settledLotPriceCents:639`; `pests.ts:363,295`;
  `agronomy.ts:531–675,2066–2080`; `state/invariants.ts#assertFieldChemicalState:701`.

## Arithmetic that can be stated from source (not a runtime result)

- Soybean catalog value: `70 bu/ac × 1,150¢/bu = 80,500¢/acre`
  (`catalog/data/crops/soybean.json:59–67`).
- Aphid published max preventable loss per acre at full pressure:
  `80,500 × 0.2 × 0.8 = 12,880¢/acre`; control cost `2,200¢/acre`.
- True economic threshold `2,200 / 12,880 ≈ 0.171`; flat-alert threshold
  `2,200 / (100,000×0.2×0.8) = 0.1375` (SA-01).
- `pestQualityFloor` for aphid is `1 − 0.2 = 0.8`, or `0.55` under an active
  `pest_outbreak` event (`pests.ts:287–293`).
- These bounds show the *capacity* for profit or loss; they do not establish that
  a seed-1 soybean aphid season is profitable, that treatment pays on that seed,
  or that `assertStateInvariants` holds across an actual second-season rollover.

## Finding

**SA-05 (Low).** Add a fixed-seed aphid lens (treated vs untreated, beneficial vs
spray) with a published careful-minus-control NAV/cash delta, as proposed in
[findings-and-fixes.md](findings-and-fixes.md). Runtime behavior was **not
re-probed**; no dispatcher probe was authorized, and no tests were run.
