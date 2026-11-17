# 29 — Calibrated Build Plan (Story County / Central Iowa, 2024/2025 & 2025/2026)

Planning only. Nothing in this document changes the engine, catalogs, tests,
goldens, or published validity until it is implemented with tests and source
records. Provisional values stay provisional.

## 0. Decisions adopted from external input

- GDD duality is resolved as units, not physiology: packet values are
  Fahrenheit degree-days; catalog values are Celsius degree-days. Convert only
  by scaling with `1.8`; never add or subtract 32: `GDD_F = 1.8 * GDD_C`.
- MRTN uses Iowa State Extension CROP 3073 / Regional CNRC, Iowa State Edition,
  2024/2025 release, evaluated at price ratio `0.10` (`$0.45`/lb N :
  `$4.50`/bu corn).
- Manure and nutrient compliance follow the stated Iowa Code §459 and 567 IAC
  Chapter 65 framework: CFO/AU thresholds, MMP fees, annual updates, setbacks,
  winter bans, and synthetic-N enforcement disabled.
- Contract scope includes forward, HTA, basis, minimum-price, and deferred-pay
  contracts. Exchange-traded options and futures are excluded as direct
  brokerage instruments.
- Weather remains seeded and season-coherent: same seed and run day imply the
  same weather, without drought-flood-drought-frost whiplash. Once-in-X-years
  extremes stay rare; heavier extremes are scenario toggles.
- Succession is simplified: retirement and illness/disability are active owner
  states, while owner death ends the run. No family inheritance of the farm.
  Land decisions are parcel buy/sell, fixed/flex/crop-share rent, and grazing
  leases. Hunting leases and conservation/utility easements are excluded;
  water-quality trading credits are excluded.
- `realism_v1` is the intended benchmark default once explicitly promoted,
  calibrated, and performance-gated. Tools must support array/batch work and
  `scope: "all"` without requiring per-square-metre plans.

## A. Canonical agronomy data

### A.1 GDD convention and per-crop phenology table

Engine-internal GDD stays in `°C-days`. Agent-facing documentation may show
`°F-days`, but scoring/physics must use one canonical basis.

| Crop | Tbase C/F | Tupper C/F | Maturity GDD C-days | Maturity GDD F-days | Min soil-temp gate C/F |
|---|---|---:|---:|---|---|
| Corn, 105–112 RM | 10.0 / 50.0 | 30.0 / 86.0 | 1360–1500 | 2450–2700 | 10.0 / 50.0 |
| Early corn, 90–98 RM | 10.0 / 50.0 | 30.0 / 86.0 | 1165–1280 | 2100–2300 | 10.0 / 50.0 |
| Soybean, MG 2.0–2.8 | 10.0 / 50.0 | 30.0 / 86.0 | 1220–1390 | 2200–2500 | 10.0 / 50.0 |
| Grain sorghum | 10.0 / 50.0 | 38.0 / 100.0 | 1220–1335 | 2200–2400 | 15.6 / 60.0 |
| Sunflower, oilseed | 6.7 / 44.0 | 38.0 / 100.0 | 1165–1280 | 2100–2300 | 7.2 / 45.0 |
| Canola, spring | 5.0 / 41.0 | 30.0 / 86.0 | 835–970 | 1500–1750 | 4.4 / 40.0 |
| Pumpkin | 10.0 / 50.0 | 32.0 / 90.0 | 1000–1165 | 1800–2100 | 15.6 / 60.0 |
| Dry beans | 10.0 / 50.0 | 30.0 / 86.0 | 890–1000 | 1600–1800 | 15.6 / 60.0 |
| Winter wheat, post-vernal | 0.0 / 32.0 | 25.0 / 77.0 | 1000–1165 | 1800–2100 | 3.0 / 37.4 |
| Oats, spring | 4.4 / 40.0 | 29.0 / 84.0 | 780–890 | 1400–1600 | 3.0 / 37.4 |
| Malting barley | 4.0 / 39.2 | 28.0 / 82.4 | 750–860 | 1350–1550 | 3.0 / 37.4 |
| Potato | 7.2 / 45.0 | 29.0 / 84.0 | 945–1110 | 1700–2000 | 7.2 / 45.0 |
| Sugar beet | 4.4 / 40.0 | 30.0 / 86.0 | 1335–1500 | 2400–2700 | 4.4 / 40.0 |
| Alfalfa, per cut | 5.0 / 41.0 | 30.0 / 86.0 | 250–305 | 450–550 | 4.4 / 40.0 |
| Cover mix, fall biomass | 0.0 / 32.0 | 25.0 / 77.0 | 220–445 | 400–800 | 1.0 / 33.8 |

### A.2 MRTN bands, rotation credits, and continuous-corn drag

- Corn following soybean: MRTN `148 lb N/ac`; profitable range `135–160 lb N/ac`.
- Corn following corn: MRTN `202 lb N/ac`; profitable range `185–218 lb N/ac`.
- Continuous corn: `-5%` to `-15%` baseline yield-ceiling penalty versus corn following soybean.
- Soybean nitrogen credit, `+30` to `+50 lb N/ac`, is already embedded in corn-following-soybean MRTN; do not subtract it again from `148`.
- Terminated alfalfa, first-year corn: `+100` to `+140 lb N/ac` for good stands over 4 plants/sq ft; `+60` to `+90` for fair stands of 2–3 plants/sq ft; second-year corn: `+30 lb N/ac`.
- Cereal rye cover: `-20` to `-40 lb N/ac` early-spring immobilization penalty when terminated fewer than 10 days before planting.

### A.3 Planting, crusting, replant, heat, and ET response

- Corn planting optimum: Apr 20–May 5, DOY 110–125; penalty `-0.5%/day` May 11–20 and `-1.5%/day` after May 20.
- Soybean planting optimum: Apr 25–May 15, DOY 115–135; penalty `-0.4%/day` May 21–Jun 5 and `-1.2%/day` after Jun 5.
- Spring small grains optimum: Apr 1–Apr 25, DOY 91–115; penalty `-1.0%/day` after May 1.
- Crusting: heavy rain over 25 mm within 48 hours of planting on loam/clay-loam reduces emergence 20–35%.
- Replant triggers: corn below 18,000 plants/acre versus 32,000 target before May 25; soybean below 65,000 plants/acre versus 135,000 target before June 10.
- Stage-specific water stress uses `1 - Y/Ym = Ky * (1 - ETa/ETm)`:
  corn overall 1.30, V6–V12 0.40, VT–R1 1.50, R2–R5 0.80; soybean overall 0.85, R1–R2 0.50, R3–R5 1.10; small grains overall 1.00, boot/anthesis 1.30; potato seasonal 1.10 with tuber initiation/bulking 1.25; sugar beet seasonal 1.00; alfalfa seasonal 1.10.
- Flowering heat: corn above 35.0 C at VT–R1 loses 5–10% per day; soybean above 35.0 C for more than 3 consecutive days at R1–R2 aborts flowers at 3% per day; small grains above 32.0 C at anthesis lose 4% per day to floret sterility.

## B. Manure and nutrient legal framework

- Species/storage nutrient values in `lb/1,000 gal` or `lb/ton`:
  swine liquid deep pit 50 N / 35 P2O5 / 30 K2O, 90–100% year-one N;
  beef solid feedlot 15 / 10 / 12 per ton, 30–40%;
  dairy liquid slurry 24 / 12 / 22 per 1,000 gal, 50–60%;
  poultry dry layer/broiler litter 60 / 55 / 40 per ton, 70–80%.
- Incorporation losses: under 5 hours direct injection/immediate incorporation under 5%, default 2%; within 24 hours 10%; 1–4 days 15–30%; surface broadcast over 4 days 30–50%.
- CFO threshold is design capacity over 500 AU, not active herd size.
- Initial MMP filing fee `$250`, plus `$250` construction permit fee at or above 1,000 AU; annual fee `$0.15/AU`.
- Filing/retention: annual update on the facility anniversary month; full P-Index update every 4 years; soil tests every 4 years at one sample per 10 acres; retain application/yield/soil records for 5 years.
- Setbacks: 200 ft from designated high-quality water sources, lakes, rivers, streams, and sinkholes; 50 ft if injected or incorporated within 24 hours on the same date or if a 50-ft permanent vegetated buffer is maintained; 800 ft from Outstanding Iowa Waters.
- Winter rules: liquid CFO manure over 500 AU is prohibited on snow-covered ground Dec 21–Apr 1 and on frozen ground Feb 1–Apr 1, except emergency DNR variance.
- Synthetic N has no separate statutory threshold in the supplied framework; synthetic-NMP enforcement stays disabled/unconfigured.

## C. Markets, finance, insurance, programs, tax, lenders, land

- Contract mechanics:
  HTA locks futures reference with `$0.02–$0.04`/bu fee; rolls add spread plus `$0.03–$0.05`/bu; shortfall uses replacement spread plus `$0.10–$0.15`/bu cancellation fee.
  Basis locks local basis for `$0.00–$0.02`/bu; futures remain open until first-notice day.
  Minimum-price locks a cash floor minus `$0.15–$0.30`/bu option premium and `$0.04`/bu service fee.
  DP transfers title at delivery; DP storage/service is `$0.05`/bu/month; post-Jan 1 deferred-payment checks carry no fee.
- Direct brokerage in options/futures is out of scope; model elevator forward, HTA, basis, minimum-price, and DP contracts only.
- Crop insurance, Story County 2025/2026:
  corn RP projected `$4.62`/bu and harvest `$4.75`/bu, benchmark APH `205 bu/ac`;
  soybean RP projected `$11.09`/bu and harvest `$12.63`/bu, benchmark APH `62 bu/ac`;
  enterprise-unit producer premiums approximately corn `$4.15`, `$7.65`, `$12.85`, `$23.75`/ac at 65/75/80/85% coverage and soy `$2.65`, `$5.05`, `$8.70`, `$15.25`/ac.
  Sales closing Mar 15; final planting May 31 corn and Jun 15 soybean; late planting 25 days at `-1.0%/day`; prevented planting 55% corn and 60% soybean; acreage report Jul 15; premium due Aug 15.
  Notice of loss is due within 72 hours of damage discovery or harvest completion, with a hard Dec 10 cutoff; damaged strips must not be destroyed/replanted/harvested before adjuster inspection/release.
- FSA 2026: effective reference prices corn `$4.42`, soybean `$10.71`, wheat `$6.35`, oats `$2.40`; PLC pays on 85% of base acres times PLC yield times positive reference-minus-MYA gap; ARC-CO triggers below 86% of county benchmark revenue and caps at 10% of benchmark revenue; sign-up Sept 16–Dec 11; payment cap `$125,000`/entity; AGI limit `$900,000`; sequestration cut 5.7%.
- Grants/conservation: EQIP cover crops `$34–$42`/ac, 3-year contracts, `$450,000` aggregate cap, ranked, 60–120-day reimbursement lag; IDALS first-time cover crop `$25`/ac up to 160 ac; CRP 10–15-year contracts, Story County rental `$245–$290`/ac/yr paid in October, no commercial harvest/grazing outside emergency declarations, `$50,000` annual CRP cap.
- Tax model is explicitly simplified, not legal advice: cash basis; qualified farmers with at least 2/3 farm income owe no quarterly estimated penalties if 100% is filed/paid by Mar 1; Section 179 cap `$1,220,000` with phase-out at `$3,050,000`; bonus depreciation 40% for 2025 and 20% for 2026; MACRS 7-year machinery and 10-year grain bins/single-purpose ag structures; prepaid input cap 50% of non-prepaid deductible farm expenses; Story County ag assessment `$32–$42`/ac.
- Lenders: commercial operating Prime + 1.0% to 7.75–8.75%, 1-year revolving blanket lien; equipment term 6.75–7.75%, 5–7 years, 20% down, purchase-money security interest; FSA direct operating up to `$400,000` at 5.375% for 1–7 years; FSA direct ownership up to `$600,000` at 6.250% up to 40 years; FSA guaranteed up to `$2,558,000` at prime + 1.5% with 90% federal guarantee; commercial denial routes to FSA when working-capital ratio is below 0.10, debt-to-asset above 0.70, or DSCR below 1.15x.
- Land: Story County cash rent `$270`/ac overall, high CSR2 over 85 at `$330`, medium `$285`, low `$245`; farmland value `$11,800–$12,500`/ac; FINBIN top-20% cash-grain benchmarks net farm income `$120–$180`/ac, operating margin above 20%, asset turnover above 25%, term-debt coverage above 1.50x.

## D. Weather and events

- Anchor: Ames/ISU Agronomy Farm in Story County, NOAA NCEI `USW00014933` / IEM `AMW`, 42.03N/-93.62W, 1991–2020 normals, annual precipitation `959.0 mm / 37.75 in`, mean temp `9.2 C / 48.6 F`.
- Confirm all monthly Tmax/Tmin, precipitation, wet-day counts (`101.8 days/yr`), solar (`15.3 MJ/m²/day`), and ET0 (`3.2 mm/day`) tables.
- Wet/dry Markov transitions for days at or above 0.25 mm:
  MAM 0.26/0.48; JJA 0.21/0.42; SON 0.18/0.39; DJF 0.15/0.35.
- Precipitation Gamma: summer convective k 0.65, theta 18.2 mm; spring stratiform k 0.88, theta 9.5 mm.
- Spatial correlation: temp/solar above 0.98 countywide; convective rain `r(d) = exp(-d / 8.5 km)`.
- Extremes and impacts:
  derecho over 75 mph, 1-in-15 to 20 years, corn loss 30–70%, harvest speed -60%, outage 5–14 days;
  major flood over 48-hour inundation, 1-in-10 to 15 years, 100% lowland loss, zero trafficability 14–21 days;
  severe drought PDSI below -3.5, 1-in-10 years, yield loss 40–60%;
  heat dome above 35 C for at least 5 July days, 1-in-6 years, corn pollination loss 5–10%/day plus 1.5% livestock heat mortality;
  severe hail over 1.5 in, 1-in-3 years at swath scale, 40–100% stage-dependent loss;
  late spring frost below -2.2 C after May 10, 1-in-12 years, kills emerged soybean and requires replant, corn below V5 survives;
  early autumn freeze below -2.2 C before Sept 25, 1-in-15 years, premature black layer, test weight -2 to -4 lb/bu, harvest moisture +4%;
  severe blizzard or heavy snow over 12 in with wind over 35 mph, 1-in-4 years, halts grain hauling 3–5 days, feed intake +15%, calf/lamb cold mortality +2%.
- Harvest moisture and drydown: corn target 15.0%, typical harvest 18–26%, drydown 0.50–0.75%/day when VPD above 1.2 kPa and 0.10–0.20%/day when below 10 C or VPD below 0.4 kPa; soybean target 13.0%, typical 11–16%, rapid EMC tracking with 2–4% drops in 6 low-RH hours, shatter -0.5 bu/ac per 1% moisture below 11.0%.

## E. Livestock, dairy, apiary, disease, machinery

- Livestock baselines: swine finish, beef feedlot, beef cow-calf, broilers, layers, and sheep tables are approved baselines.
- Dairy: Wood’s lactation model `Y_t = a t^b e^{-ct}`, 305-day lactation, 60-day dry period, peak 85–100 lb/day at days 50–60, RHA 24,500–26,500 lb/yr; Class III base `$17.50–$19.50`/cwt; protein base 3.1% at ±`$2.10`/lb; butterfat base 3.8% at ±`$2.45`/lb; SCC premium +`$0.40`/cwt below 100k, penalty -`$0.75`/cwt at 350–500k, rejection at or above 750k cells/mL or positive antibiotic screen.
- Apiary: bloom calendar Dandelion Apr 15–May 20, white/alsike clover Jun 1–Jul 15, sweetclover/alfalfa Jun 20–Aug 10, goldenrod/aster Aug 25–Oct 15; surplus honey 55–75 lb/hive/yr above 60 lb winter reserve at `$5.00`/lb local and `$2.20`/lb bulk; Varroa treatment `$8.00`/hive at 80–95% efficacy with 56-day withdrawal before supering; winter loss 25–35%; queen replacement `$45`; pollination contract `$65–$90`/hive.
- Disease and withdrawals: ASF swine triggers immediate 3-mile standstill plus 30-day trace-back lock; dairy HPAI triggers isolation plus 14-day milk hold; poultry HPAI triggers full depopulation, 6.2-mile/10-km control zone, and USDA indemnity; injectable antibiotics 18–28-day pre-slaughter withdrawal, medicated feed 5–7 days, Grade-A beta-lactam milk discard 72–96 hours.
- Machinery, labor, bins/dryers, transport: implement speeds/efficiencies/fuel, 2026 ISU custom rates, USDA NASS `$19.10`/hr average wage + 12–15% benefits, `$4.00–$5.50`/bu bin capital cost, `0.018–0.022 gal LP/bu/pt` drying fuel, 80,000-lb GVW, 10,000–15,000-lb/axle Feb–Apr county spring frost limits, and the 150-air-mile farm CDL exemption.

## F. Land rights and alternative revenue

- Owner lifecycle: retirement and illness/disability remain active, non-terminal owner states. Retirement removes active operator field labor and shifts the farm to landlord/manager behavior without ending the run. Illness/injury temporarily reduces available operator labor 50–100% for 14–90 days and forces hired/custom-hire coverage. Death or bankruptcy/foreclosure ends the run; no family inheritance of the operating farm.
- Allowed parcel transactions: buy at market value plus closing; sell with capital-gains calculation; fixed cash rent in/out; flexible cash lease with base rent plus revenue/yield bonus above a trigger; 50/50 crop-share leases splitting yield, seed, fertilizer, chemical, and drying; pasture/grazing leases per acre or per AUM.
- Secondary items: drainage-district assessments are full mechanics at `$5–$25`/ac on tiled parcels; seed-production contracts are scenario-only with 15–25% premiums, isolation, detasseling, and harvest rules; grain-bank/practice premiums are full mechanics at `$10–$20`/ac for verified no-till/cover crops plus feed-mill grain-bank credits; hunting leases, conservation/utility easements, and water-quality trading credits are explicitly excluded.

## Implementation batches

### Batch 1 — Canonical agronomy units and MRTN
- Add explicit `°C-days` canonical storage plus `°F-days` display/conversion helpers; reject unit-ambiguous GDD catalog rows at load time.
- Replace provisional MRTN rotation bands and credits: `src/farmbench/engine/nutrient-recommendations.ts`, catalog nitrogen references, and `tests/unit/runner/nutrient-recommendations.test.ts`.
- Add per-crop planting-delay, crusting/replant, stage-specific ET/Ky, and heat thresholds with tests keyed to the canonical table.
- Explicitly record alfalfa N behavior and soybean N-credit/no-double-count rule.

### Batch 2 — Full NMP/manure enforcement
- Replace calendar-only winter gating with frozen/snow-covered checks, incorporation timing/volatilization, setbacks, CFO/AU filing/fees/deadlines, MMP records, and synthetic-N threshold **disabled** as specified.
- Validate manure profiles/units and manure application records.
- Keep legal behavior deterministic and seeded; do not model unobservable external submissions.

### Batch 3 — Contracts, insurance, programs, tax, lenders, land values
- Implement HTA/basis/minimum-price/deferred-pay settlement, rolls, shortfalls, cancellations, and fees; keep exchange-traded options/futures out of scope.
- Implement RMA prices/APH/coverage/subsidy/deadlines, prevented planting, 72-hour notice/adjuster rules, ARC/PLC formulas/caps/deadlines, EQIP/CRP/catalog programs, simplified tax elections/schedules, lender underwriting/fallback triggers, and county land/rent/benchmark tables.
- Treat every supplied range as a calibrated band test, not a journaled estimate.

### Batch 4 — Season-coherent weather and toggleable extremes
- Encode the Ames anchor, normals, wet/dry Markov transitions, Gamma amounts, and exponential spatial decay.
- Preserve seeded determinism: identical seed/date ⇒ identical field weather.
- Encode return-interval/severity bands; keep heavier scenarios as toggleable packs.
- Implement moisture/drydown behavior including VPD dependence and soybean EMC/shatter behavior.

### Batch 5 — Livestock, dairy, apiary, disease, machinery calibration
- Encode species lifecycles/rations/FCR/mortality/manure-removal factors.
- Implement Wood’s lactation curve, component pricing, SCC/withdrawal gates, dry-off rules, and pickup/cooling constraints only as far as Plan 11 scope requires.
- Encode forage/bloom calendar, apiary treatment/withdrawal, survival curves, and contract terms as simulation parameters.
- Add reportable-disease standstills, holds, depopulation/control zones, indemnity, and withdrawal clocks.
- Replace flat machinery hours with combination-level performance/fuel/labor values and catalog custom rates; encode repair/breakdown/parts/depreciation and CDL/road rules.

### Batch 6 — Succession simplification and parcel-market transfers
- Replace inheritance transfer machinery with:
  retirement/illness as active non-terminal states;
  owner death or bankruptcy/foreclosure as run-ending outcomes;
  parcel buy/sell, fixed/flex/crop-share rent, and pasture/grazing contracts only.
- Remove or gate `transfer_farm_ownership` and succession-transfer state.
- Update tool inventory, docs, audit, and tests to match the reduced scope.

### Batch 7 — Realism-v1 promotion with scalable tools
- Keep `standard` behavior bit-identical until an explicit promotion vote.
- Make array/batch calls and whole-enterprise `scope: "all"` first-class in tools, dispatch, envelopes, and observations.
- Implement zone plant/harvest/spray registry wiring, grid/weather deltas, and persistent pools only as needed for promotion.
- Rebaseline goldens deliberately; document comparability impacts; measure tick/observation budgets.

## Acceptance gates

1. Every externally supplied value lands with source/edition/date, units, applicable range, tolerance, and a named test.
2. No calibrated claim is stated as official until its test and tolerance pass.
3. Owner death ends the run without inheritance; retirement/illness remain playable.
4. Weather is reproducible by seed/day, season-coherent, and extreme scenarios are explicit toggles.
5. Realism default changes only after an explicit recorded promotion decision.
6. Existing determinism checks (`tick`, `runTick` system-set equality, goldens, archive verification) continue to pass; any intentional golden move is documented, not silent.
7. Docs lint passes for cross-references; `plans/18` remains the task ledger and Plan 19 remains the register.

## Explicitly out of scope for this plan

- Real external source retrieval and reviewer engagement.
- URL hunting or citation formatting as an end in itself; decisions and values matter more than links.
- Publishing a leaderboard season or running provider pilots.
- Hard-mode systems from Plan 16 unless explicitly promoted.
