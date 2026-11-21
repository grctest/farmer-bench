# Stage 7 — Profit

Agent goal: does a fixed-seed 365-day forage year pay back seed, cutting, baling and storage spoilage?

## Intended behavior (design intent)

`lat.md/scoring.md#NAV and outcomes` defines dual-basis NAV and `scoreFarmRun` profit as terminal minus opening NAV; `lat.md/scoring.md#Rankability and validity gates` and `lat.md/validity-evidence` require scenario baselines; root `README.md:3-7` states the shipped driver is not reliably profitable across seeds and the engine's crop quality/yield factors are partial and uncalibrated. `lat.md/agent-readiness.md#Final remediation pass` says profitability floors and fixed-cost/yield calibration remain open by design/external data.

## What works now (verified seed 1)

- The forage loop is cash-generating in isolation. Seed-1 probe: mow on day 1, six cure nights, salvage bale on day 8 (197,552 kg, book 6¢/kg), `sell_forage` of the whole lot → `revenueCents: 3,555,936` (18¢/kg), with balanced cash/ledger and lot consumption. Cash after the 9-day cycle was 2,979,669¢ above opening, i.e. the hay sale **does** pay back cutting/baling/spoilage and then some in the short run.
- The simulation runs the full horizon: a 365-day probe advanced exactly 1,456 ticks with no invariant failure and no `CROP_SETTLEMENT_FAILED` notices; `scoreFarmRun` returned `outcome: 'completed'` (not bankrupt).

## What is broken or missing now (current source)

- **N2 still-open (High) — the year is not profitable.** Same 365-day probe with one profitable hay sale ended with `profitCents: -985,171` (about -$9.85k), opening NAV 26,586,000¢ vs terminal NAV 25,600,829¢, cash down from 10,000,000¢ to 8,135,205¢. Fixed household/rent/living costs accrue nightly (`src/farmbench/engine/finance-system.ts#createFinanceSystem`, `lat.md/finance.md#Night settlement`) and are not offset by a single hay cycle at current calibration. This matches the cross-persona residual in `lat.md/agent-readiness.md#Final remediation pass`.
- **No forage-specific validity/golden scenario.** There is no `scripts/check-reference-year.ts`-style scenario that plants/mows/bales hay, sells or feeds it, and asserts profit ≥ 0; the generic scripted driver (`src/farmbench/runner/scripted.ts`) does not exercise the forage seam. The agent has no published expected result to aim for.
- **Quality/price miscalibration reduces the realism of the profit.** A rain-ruined lot booked at 6¢/kg is sold at 18¢/kg (stages 5-6), so the short-run "profit" is partly an artifact of the sale ignoring quality. Conversely, the lack of a forecast gate (stage 3) means the agent cannot reliably produce a high-quality premium bale on a fixed seed.
- **S7/S8 residuals compound yield uncertainty:** bale tonnage comes from the orphan `FORAGE_CROPS.yieldKgHa` band rather than stand biomass (`src/farmbench/engine/forage.ts#baleForage:432-442`), so a planted crop's real yield/soil management does not change the hay outcome.

## Exact fixes

- After S1/S3/S4 are in place (they are), add a forage-only reference scenario: a committed seed-1 driver that mows/bales/sells one field, asserts a positive hay-sale cash delta and a balanced ledger, and publishes a baseline. Extend `lat.md/validity-evidence.md#Baselines` with it.
- Calibrate fixed household/rent costs and realized forage yield/pricing together, then set a profitability floor only with external economic data (do not introduce arbitrary constants). Track N2 as the last open item per `lat.md/agent-readiness.md#Final remediation pass`.
- Price hay from settled lot value/RFV (stage 5/6 fix) so a high-quality, well-cured bale earns a real premium and a rain-damaged bale is discounted, making profit a function of skill rather than a fixed catalog price.

## Citations

- `lat.md/scoring.md#NAV and outcomes` → `src/farmbench/engine/scoring.ts#scoreFarmRun:419-454`
- `lat.md/finance.md#Night settlement` → `src/farmbench/engine/finance-system.ts#createFinanceSystem`
- `lat.md/agent-readiness.md#Final remediation pass`, root `README.md:3-7`
