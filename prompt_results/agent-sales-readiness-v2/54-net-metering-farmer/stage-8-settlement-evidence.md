# Stage 8 - Settlement and evidence

Persona move: "at the end of the 365-day year, did any net-metering value actually land in cash, receivables, NAV or buyer standing - or was it cosmetic?"

Docs consulted: `lat.md/scoring.md#NAV and outcomes`, `lat.md/scoring.md#Evidence and counterfactual lanes`, `lat.md/validity-evidence.md#Counterfactual lens harness`, `lat.md/runner-scripts.md#Quality and disclosure helpers`, `lat.md/enterprise-economics.md#Energy lifecycle`.

## What works

- Both settlement legs are real balanced ledger postings, not notices:
  - energy contract revenue: `other_income` credit / cash debit, once per site-year - `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (`:993-1013`), once key `energy-settlement:<asset>:<year>` (`:507-513`).
  - export credit: `other_income` credit / cash debit, once per year and meter sequence - `src/farmbench/engine/power-system.ts#settlePowerExport` (`:703-746`).
- Both read `finance.cashCents` back from the posted ledger (`accountBalanceCents`), so the cash/ledger invariant holds.
- The export tool refuses during an outage without destroying the meter (`:656-669`) and refuses replays (`:670-692`); the lien gate blocks pledged sites (`diversification.ts`, `:82-95`).
- Caller price is discarded (stage 7).

## What is broken or missing

1. **No committed 365-day artifact exercises the net-metering loop.** `docs/reference/scripted-year-baseline.json` contains no power, export meter or energy-site settlement; the only "energy" entries are lens ids. No scripted scenario converts a field to solar/wind or calls `sell_power_export` - the closest energy scenario settles ecosystem credits, builds a digester and settles biogas (`src/farmbench/runner/scripted.ts#SALES_MECHANIC_SPECS`, `:883-903`). So there is no fixed-seed evidence that the export path pays in a full year.
2. **The persona's committed counterfactual is a proxy near-duplicate.** The 54-net-metering lens is `powerLens('54-net-metering-farmer', 'power availabilityFactor', 1, 0.55, ['credited','unmetered'])` - `src/farmbench/runner/lifecycle-drivers-environmental.ts` (`:1476-1479`); lens 53 is the same helper with control 0.5 (`:1469-1475`). `powerLens` sets `extendedSystems.power.availabilityFactor` directly and injects a synthetic `CF-POWER-LOT` with `productId: 'electricity'`, value 80,000 vs 10,000 cents (`:610-647`). It never calls `settleEnergyContracts` or `settlePowerExport` and never produces exported kWh.
   The committed artifact confirms the arithmetic: lens 53 delta 1,320,000 = 2,500,000 x (1 - 0.5) + 70,000; lens 54 delta 1,195,000 = 2,500,000 x (1 - 0.55) + 70,000 (`docs/reference/scripted-year-baseline.json`, `:1375-1392`; `auto_feeder` capital 2,500,000 in `automation-profiles.ts`, `:61-71`; power-continuity write-down `scoring.ts`, `:680-687`). The careful hashes of 53 and 54 are identical (`5b3145...`), proving the same careful arm. So the published evidence for "net metering" is a power-availability NAV bucket plus a lot mark, not a metering or sale outcome.
3. **The value is not carried as a receivable or NAV.** `exportMeterKwh` is not read by any NAV function; the credit exists only at the instant of sale. If the agent settles energy on day 365 but does not sell the export in the same day's `M/A/E` rounds, the credit is lost at season end. There is no automatic settlement (stage 6).
4. **Buyer standing never moves.** There is no power counterparty in `reputation.ts#COUNTERPARTY`; the export posting is plain `other_income`.
5. **The only settlement day is the last day of the season.** `ENERGY_SETTLEMENT_DAYS = 365` and the `clock.day < 365` gate (`diversified-enterprises.ts`, `:280`, `:920-932`) mean the export meter cannot exist before day 365 in a one-year run. Any outage on that day blocks the sale (stage 6, `:656-669`), and the meter has no NAV fallback.
6. **A same-day conversion can settle a full season.** The `due` filter checks only `lastSettledYearIndex` and the once key (`:903-910`), not `installedDay`, so converting a field on day 365 and immediately settling banks a whole year of irradiation and export it never experienced - contradicting the comment that "day-1 hindsight cannot bank a season of weather" (`:920-921`).

## Fix

- Add a fixed-seed (`--seed 1`) reference attempt or golden scenario that converts a field, runs to day 365, calls `settle_energy_contracts` and `sell_power_export`, and records cash/NAV deltas - the only way this persona's loop becomes evidence-backed.
- Replace lens 54's proxy with a lens that exercises the export meter (or mark it `proxy: true` and rename it), and drop the 53/54 duplicate.
- Carry `exportMeterKwh` into NAV as a receivable (or auto-settle at year end) so unsold credit cannot vanish.
- Gate `settleEnergyContracts` on `installedDay < clock.day` (or prorate by days installed) to stop same-day full-season settlement.
- Add a power counterparty (or state explicitly that standing is out of scope) if buyer standing is meant to be part of the lens.

## Evidence summary

- Works: real cash postings from `settleEnergyContracts` and `settlePowerExport`, once keys, grid-down refusal, lien gate.
- Missing: any 365-day fixed-seed exercise; the committed 54 lens is a proxy duplicate priced by the opt-in power bucket and a synthetic lot (`scripted-year-baseline.json`, `:1385-1392`); meter not in NAV; one-day window; no standing.
