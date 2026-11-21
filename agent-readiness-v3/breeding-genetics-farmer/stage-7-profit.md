# Stage 7 — Profit

## Intended behavior

`lat.md/scoring.md#NAV and outcomes` says `scoreFarmRun` compares opening and terminal NAV on holding/forced-liquidation bases; `lat.md/validity-evidence.md#Baselines` notes the reference year is reproducibility evidence, not a profitability guarantee. `lat.md/livestock-systems.md#Genetics and breeding` and `#Advanced reproduction` frame genetics as a herd-quality edge. The persona's premise is that genetic discipline is rewarded within a 365-day horizon through better sale values and that inbreeding is punished through quality.

## What works now

- Money genuinely moves through the ledger: a seed-1 genetics year can book sync protocols ($320), embryo transfers ($2,500), AI services ($35), and cull payouts (one dairy cull returned $1,277 cash) with balanced postings and ledger-derived cash (`src/farmbench/engine/advanced-reproduction.ts:105-124`, `src/farmbench/tools/registry/animal-care.ts:143-149`).
- `snapshot(run).navCents` and `navBasis` are available for score reads; the seed-1 opening NAV is `26,586,000` cents and remained `26,586,000` cents after purchases, a sync, a transfer, and a cull in the probe (purchases convert cash to livestock book value; sale payouts offset removed book value).
- Calving adds head (`src/farmbench/engine/livestock-breeding.ts:256-265`), which has real NAV value in the herd book value, so a successful gestation is not a pure no-op.

## What is broken / missing now

1. **Genetics does not reach revenue or NAV.** Sale prices are weight × condition × catalog price (`src/farmbench/engine/livestock-breeding.ts:136-155`, `src/farmbench/tools/registry/animal-care.ts:688-706`, `registry-livestock.ts:1202-1225`); NAV has no EPD/genetics bucket (`src/farmbench/engine/scoring.ts`, no genetics references). A superior selection index, a low inbreeding coefficient, and a successful donor ET all settle the same cash as an unimproved animal of equal weight/condition. Genetic discipline is **cosmetic** within a year. (BG-13)
2. **Inbreeding is never punished.** Offspring `inbreedingCoefficient` is hardcoded `0` (`livestock-cohorts.ts:1149`) and no quality/sale factor consumes inbreeding anywhere. The `selectMatings` ceiling rejection is advisory only; a caller can ignore `accepted:false` and `breed` anyway. (BG-05)
3. **The tech tree has no working engine to run for a year.** With the only non-crashing purchase path, a herd cannot be bred after day 1 (BG-02), and an adult purchase crashes (BG-01). A full seed-1 genetics season cannot be executed through tools without starving the herd (feed/water logistics are a separate enterprise) or hitting the invariant wall.
4. **Costs are real but benefits are not.** Sync ($320) and ET ($2,500) are charged to `veterinary`/`cash`, while their only payoff is `breeding.status='bred'` on the recipient, which any plain `breed` call also achieves for $35. Net present value of the assisted-reproduction branch is negative for this persona at seed 1. (BG-07, BG-09)
5. **Benchmark-wide profitability is unresolved.** Consistent with `lat.md/agent-readiness.md#Final remediation pass` and `lat.md/validity-evidence.md#Baselines`, fixed-cost/yield calibration still leaves the reference script unprofitable on the published seeds and there is no profitability floor; no scenario, including this one, can be shown to "turn a profit" from genetic discipline at present. This is an open-by-design external-data item, not a locally implementable bug.

## Exact fixes

- Introduce a published, catalog-backed genetics value factor in sale settlement: extend `defaultCullPriceCentsPerHead`/auction book value with an EPD-index premium and an inbreeding discount derived from the real ledger, so selected sires/dams change cash.
- Write the chosen mating's EPDs and computed inbreeding onto `herd.breedingInputs` at `breed`/ET time, propagate them to offspring in `calveAnimals` (replacing the 0.5/0.3 constants and hardcoded 0), and include them in NAV herd valuation.
- Make `selectMatings` recommendations enforceable: have `breed` refuse a pair above `DEFAULT_MAX_INBREEDING_PCT` unless the caller supplies an explicit override reason, so the ceiling is a real constraint.
- Fix BG-01/BG-02 so a breedable replacement can be acquired and mated within the horizon; then publish a fixed-seed reference season for the genetics persona with a defined score band.
- Treat benchmark profitability calibration as a separate program decision; do not paper over it with arbitrary constants in this scenario.

## Findings

BG-01, BG-02, BG-05, BG-07, BG-09, BG-13.
