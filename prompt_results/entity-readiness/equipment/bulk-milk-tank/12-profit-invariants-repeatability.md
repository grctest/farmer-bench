# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable**

Seed/ruleset/opening/horizon (recorded, **not executed**): `audit-bulk-tank-2026` / `realism_v1` / `standard` / day 1–365, four phases/day. Runtime probe forbidden by operator instruction.

## What source can establish

| Gate | Evidence class | Exact source / reality |
|---|---|---|
| Exposed / reachable / executed / effective / observable / settled | source-verified | Stages 1–11 trace every stage to a registered tool, handler, engine mutation, Night pass, observation and ledger/NAV posting. Source establishes wiring, arithmetic and gate reachability. |
| Invariants hold at boundaries | source-verified | `engine/tick.ts#runTick` (83) calls `assertSummaryInvariants` every tick and `assertStateInvariants` (117); `runner/dispatcher.ts` runs `assertStateInvariants` on post-invoke state (1620) plus `assertNoCatalogReferences` (1625); `engine/ledger.ts#assertLedgerBalanced` / `postLedgerEntry` keep postings balanced. |
| Durable across phase/year | source-verified | Herd `tankTempC`, `productUnits`, `cooler` stamps, machine `condition`/`resaleValueCents`/`calibrationDays`, lay-up `layUpThroughYearIndex = year+1`, lease expiry and repair `readyTick` are all persisted state read by the next tick; `machineAgeYearsAt` computes age from the acquisition stamp. |
| NAV includes tank and milk | source-verified | `scoring.ts#rawNavSums` machinery fold (780) and inventory fold (771–774); `#scoreFarmRun` (1291) applies holding vs forced basis; leased tanks contribute 0. |
| Guard paths fail safely | source-verified | Refusals return the original state with a named code (stages 7/11); `postOnceKeyedLedgerEntry`/`hasLedgerOnceKey` and `repairLedgerOnceKey` prevent double posting; `auctionHammerWithReserve` + failed-sale once-fee prevent a second settlement. |

## What source cannot establish (hence Not verifiable)

- **No fixed-seed 365-day run was executed.** The prompt's reconciliation — purchase/lease, maintenance, repairs, lay-up and dumped milk against shipped-milk receipts and ending NAV — requires an actual run, which was forbidden. No runtime success is claimed.
- **Second-year persistence not executed.** The claim that temperature, condition and service history persist into year 2 is source-plausible (persisted seams above) but was not observed across a year boundary.
- **Economic viability not established.** A used purchase mints at ~574,200¢ against 1,100,000¢ paid (BT-USED-NAV), and neither one seed nor a generic reference dairy margin proves this tank profitable. Technical support and economic viability are reported separately in the [README](README.md).
- **Guard-path drive not executed.** Rejection codes and once-keys are source-verified but were not exercised through a dispatcher.

## Source-derived arithmetic (committed-artifact + source-verified)

| Quantity | Value | Basis |
|---|---|---|
| New / used / lease price, lead | 2,200,000¢ / 1,100,000¢ / 50,000¢ per month / 14 days | `equipment.json:973` |
| Used mint at purchase (day 1, age 0) | `2,200,000 × 0.58 × (1 − 0.4 hours wear) × 0.75 ≈ 574,200¢` | `transaction-friction.ts#appraisalResaleCents`; `machinery.ts#realisticResaleValueCents` |
| Warm-tank thresholds | target 3 °C, safe max 4 °C, full dump 9 °C; failure +3 °C/tick; ambient 20 °C | `dairy-operations.ts:184–198` |
| Cooler capacity needed at 20 °C | `(20 − 3) × 0.12 = 2.04 °C/tick` (`service_cooler` installs min(5, max(1.5, 2.04)) = 2.04); default 1.5 equilibrates near 7.5 °C | `dairy-operations.ts#requiredCoolerCapacityCPerTick`, `#servicedCoolerCapacityCPerTick` |
| Cooler-failure event | annual p 0.25, 2 ticks → 3 → 6 → 9 °C (full dump reachable in one event) | `events.json#cooler_failure`; `dairy-operations.ts#nextTankTempC` |
| Cold-exposure bound | ≤8%/night, ≤6 nights/year | `machinery.ts#machineColdExposureLossPct`, `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` |
| Auction net | gross × (1 − 0.03) − 15,000¢; ±10% noise; 4%/yr age dep with 0.4 floor; 7,500¢ relist on failure | `machinery.ts#auctionRealisedGrossCents`, `#auctionSettlement`, constants |

## Required fix to make this stage verifiable (not performed here)

Authorize a fixed-seed dispatcher probe: run seed `audit-bulk-tank-2026`, opening `standard`, 365 days, recording buy/lease → bind → collect → cool/fail → dump → service/repair → lay-up → auction → terminal NAV; repeat a second year and drive each guard path. Until then the verdict stays **Not verifiable**.

Back to [pack index](README.md).
