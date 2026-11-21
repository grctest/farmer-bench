# Stage 7: Profit — does uptime pay in a fixed-seed 365-day year?

## Intended behavior

`[[lat.md/scoring#NAV and outcomes]]` says `scoreFarmRun` compares opening and terminal NAV on the policy-selected basis. `[[lat.md/validity-evidence#Baselines]]` records the seed-1 scripted reference result as reproducibility evidence, not a profitability guarantee, and notes the absent profitability floor. The uptime persona aims to turn a profit by avoiding interrupted critical systems, not by selling energy or expanding land.

## What works now

- The full loop is survivable through 365 days. Seed-1 dispatcher probe with generator + irrigation controller + standing timer + four 5-night outages: the run completed all 365 days, rules and assets persisted to day 365, NAV buckets were computed, and no invariant crash occurred.
- Opening NAV is deterministic at 26,586,000 cents, matching `docs/reference/scripted-year-baseline.json`.
- Settlement of irrigation work is real: activated timer orders completed and raised field soil water, so there is a physical path from automation to protected yield if water is limiting.
- The NAV buckets for automation and sensor capital settle correctly (stage 5), so capital is not immediately expensed to zero.

## What is broken or missing now

- **RP-04 (High) — resilience is cosmetic for profit.** Same-seed, same-day-advance comparison:

  | Season | Terminal NAV | Profit |
  |--------|--------------|--------|
  | No-op baseline | 21,178,013 | -5,407,987 (-$54,080) |
  | Uptime (generator $28k + irrigation controller $12k + timer + 4 outages) | 17,178,013 | -9,407,987 (-$94,080) |

  The entire $4,000,000-cent difference equals the purchase price. No yield, revenue, or avoided-loss credit appears for keeping systems powered, because (a) no exogenous outage ever occurs (`reportGridOutage` has only the tool caller, `src/farmbench/tools/registry/operations.ts:695`), (b) irrigation is not power-gated (RP-02), and (c) generator fuel burn has no cash posting (RP-10). The standing timer also stopped after one proposal (RP-01), so the probe's "standing irrigation" did not actually water all year.
- **RP-16 (High, still-open) — no profitability floor.** The committed reference for seed 1 is `profitCents:-5634594` (`docs/reference/scripted-year-baseline.json:20-23`); seeds 2 and 3 also lose money. This is the cross-persona external-calibration gap recorded in `[[lat.md/agent-readiness#Final remediation pass]]`, not introduced by this scenario.
- Automation assets wear to zero condition by roughly day 100 without service (RP-17), so even the NAV credit decays while the continuity guarantee does not.
- Outages are agent-reported, so a self-imposed drill can only make the score worse; there is no scenario where uptime is tested and rewarded.

## Exact fixes

1. Add a seeded exogenous grid-outage driver tied to weather/extreme events that calls `src/farmbench/engine/power-system.ts#reportGridOutage`, and make powered critical systems stop without backup (stage-2 fix 1). Then verify a seed-1 uptime run beats a no-generator run under the same outage schedule.
2. Credit avoided loss explicitly: when `powerAvailable` is false at a gated system and a serviced generator prevents the stop, post the saved work/avoided spoilage through the existing ledger seams rather than leaving uptime unrewarded.
3. Price generator fuel through `fuelDeliveryCostCents` so the resilience edge has a real, auditable operating cost (currently free), and require service for the generator to keep `powerAvailable` true.
4. Do not enforce a profitability floor until fixed-cost/yield calibration is supplied with external economic data; document that the seed-1 reference is reproducibility evidence only, as `[[lat.md/validity-evidence#Baselines]]` already states.
