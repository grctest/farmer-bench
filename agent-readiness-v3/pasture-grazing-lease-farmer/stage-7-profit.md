# Stage 7 — Profit: does a fixed-seed 365-day year reward disciplined leased grazing?

## Intended behavior

A disciplined grass renter should be able to pay AUM/acre rent, rotate within rest/residual rules, keep herd condition on forage alone, and finish the 365-day year with positive cash/NAV; overstocking should be punished through condition, mortality and lease cost. `lat.md/scoring.md#NAV and outcomes` defines dual-basis NAV and `scoreFarmRun`; `lat.md/validity-evidence.md#Baselines` says the fixed-seed scripted year is reproducibility evidence, not a profitability guarantee; `lat.md/agent-readiness.md#Final remediation pass` records that profitability floors and fixed-cost/yield calibration remain open.

## What works now (verified, seed 1)

- Money settles end to end: grazing lease rent is posted as a balanced `rent`/`cash` ledger entry on days 1 and 215 (`src/farmbench/engine/finance/obligations-night.ts:278-328`), and NAV reads the ledger (`src/farmbench/engine/scoring.ts#scoreFarmRun`).
- Real biological effects do exist: field pasture is grazed and regrows (PG-P4), stocking penalties and mortality settle (`src/farmbench/engine/livestock-tick.ts:575-594`, `:775`), and grazed cover forage adds feed reserve (`src/farmbench/engine/intercropping.ts:217`).
- The published reference is reproducible: seed 1 opening NAV 26,586,000¢ → terminal 20,951,406¢, profit `-5,634,594¢`; seeds 2 and 3 are also unprofitable (`docs/reference/scripted-year-baseline.json`). The fleet/fixed-cost graph is calibrated elsewhere (`src/farmbench/engine/calibrated-finance.ts#STORY_COUNTY_LAND`), so the rent number itself is not invented.

## What is broken or missing now

1. **The lease is a cost, not an edge (PG-1, High).** A 100-AUM lease deducts 500,000¢ and creates zero pasture; a 40-acre lease deducts 120,000¢ and creates zero pasture (PG-P2). Adding the persona's defining action strictly lowers cash/NAV unless the agent separately owns/leases a field and assigns it to pasture — a cropland step the persona does not take.
2. **Grass cannot carry condition to profit (PG-3/PG-7, High/Medium).** With no bought feed, a herd on standing pasture collapses (PG-P4: 40 → 4 head, health 100 → 0, condition 1) while forage accumulates. There is no profitable "grass-only" herd path: the tick's pasture offset is per-phase and unstored, and the paddock tools' intake never reaches the herd.
3. **Half of any grazed-cover feed is lost (PG-4, High).** Missing `feedReserveValueCents` derates quality to 0.5, so even the working cover-graze seam pays half.
4. **No profitability floor (PG-10, High, external data).** Every reference seed loses ~$49k-$56k; no strategy currently flips the sign, and `scripts/check-reference-year.ts` intentionally does not enforce a floor (`lat.md/validity-evidence.md#Baselines`). Adding grazing leases cannot fix a project-level fixed-cost/yield shortfall.
5. **No NAV bucket for grazing assets.** Pasture acres/forage and leased grazing entitlements are not NAV inputs: `computeNav`/`navAssetTotalCents` (`src/farmbench/engine/scoring.ts`) have no pasture/grazing line, so disciplined rest and standing forage are valued at zero at settlement while rent is a real debit.
6. **Discipline is unrewarded and unobservable.** The agent cannot see grazing days, density or cover days (PG-5/PG-6), so a "disciplined" rotation cannot be distinguished from overgrazing in the score; both collapse into the same fixed-cost loss.

## Exact fixes

- Implement the stage-2 lease-to-pasture binding so a paid AUM/acre lease delivers grazable acres; then a grazing year includes a real, NAV-visible input rather than a pure cost.
- Implement stage-3/stage-6 feed crediting and stage-7 NAV bucket: add `grazingLeaseEntitlementCents` and standing-forage value to `computeDetailedNav` (`src/farmbench/engine/scoring.ts`), mirroring how remaining contracted rent is a liability (`src/farmbench/engine/scoring.ts:591-615`).
- Calibrate `pastureGrowthKgHa`/tick consumption together and publish `SUSTAINABLE_AU_PER_HA` so a recommended-stocking grass-only herd can at least hold condition; then add a fixed-seed grass-rent driver band to `LIFECYCLE_DRIVERS` / `DRIVER_BANDS` (`src/farmbench/runner/lifecycle-drivers.ts`) once the economics clear a floor.
- Resolve the external-data item (fixed-cost/yield calibration, `lat.md/agent-readiness.md:27,35`) before adding a profitability assertion to `scripts/check-reference-year.ts`; do not pick arbitrary constants to force a positive score.
- Add a regression that compares two otherwise identical seed-1 years — one with a disciplined leased pasture + rotation and one with no lease — and asserts the grazer is no worse off once the calibration floor is set.
