# Stage 7 — Profit

The question: does a fixed-seed 365-day year reward storm continuity and punish unhandled outages, or are storms cosmetic? **Cosmetic.** The reference year loses money on every published seed, no scoring bucket rewards continuity or charges outage losses, and no driver exercises a storm-outage strategy.

## What works

- Scoring does credit purchased continuity hardware: `automationCapitalCents` (`src/farmbench/engine/scoring.ts:129-139`) sums `capitalCents * conditionPct / 100` over installed automation assets, and the result feeds `automationAssets` in the NAV breakdown (`scoring.ts:210,232,264,280,298`). A $28,000 generator therefore retains residual value in NAV rather than being scored as pure loss. [[lat.md/scoring#NAV and outcomes]]
- The generator purchase and incident responses post real ledger entries (`automation-assets.ts:233-261`; `emergency-response.ts:221-252`), so the cost side is auditable even though the benefit side is not.
- The 1460-tick year and dual-basis scoring are deterministic and comparable (`src/farmbench/core/calendar.ts:6,8`; `src/farmbench/engine/tick.ts:18-35`; [[lat.md/simulation#Simulation core#Phase clock]]).

## What is broken or missing for an AI agent

- **F-08 — no fixed seed is profitable.** `docs/reference/scripted-year-baseline.json:14-44` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, one harvested lot. The root `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state that fixed costs and yields need external calibration and no profitability floor is enforced. A continuity strategy cannot be shown to beat a naive one because the benchmark itself has no winning baseline.
- **F-08 — storms do not reach the score.** A caller trace of `scoring.ts` finds no `outage`, `power`, or `grid` term: the only automation-related bucket is residual capital (`:129-139`). Neither the random grid outage (`events.ts:266`) nor a skipped rule (`automation.ts:125-150`) nor an unmitigated `power_outage` incident (`emergency-response.ts:255-305`) changes NAV beyond the already-posted costs. An unhandled storm costs nothing extra; a handled storm earns nothing extra.
- **The one potential loss path is never triggered by a storm.** `INCIDENT_PLAYBOOKS.power_outage.lossPerDayCents = 12_000` (`emergency-response.ts:63-66`) would punish an unhandled outage, but storms never open that incident (see [stage 5](stage-5-compound-disaster.md)). So even the latched penalty is inert.
- **No storm-outage driver or scenario.** `farmbench run` ships `noop_loop` and `scripted_farm_year` only (`README.md:5,44-45`); no `storm_outage_continuity` driver publishes a score band, and `profit-opportunities.ts#visibleProfitOpportunities` advertises a generic `buy_automation` lever (`profit-opportunities.ts:205-207`) with no storm context.
- **F-04 — generator capital is a one-way cost.** With no refuel tool and a flat 1 L/night burn, the generator's ongoing contribution to NAV is residual capital minus purchase price; it never generates a continuity premium, so a rational score-maximizing agent would not buy it for storms.

## How to fix

1. Add an `outageContinuity` scoring bucket: reward nights where automation executed through an outage with a bounded continuity credit, and charge an unhandled-outage loss when rules skipped and no generator carried load. Publish it in `scoreFarmRun`'s breakdown (`scoring.ts:210-298`).
2. Wire the storm→incident→loss chain (F-01/F-02) so an unhandled storm actually posts the $12,000/day loss and a handled one avoids it.
3. Add a `storm_outage_continuity` deterministic driver/scenario (fixed seed) that asserts: generator purchased, outage reported, three skip nights, fuel debited, incident contained, and a score band that beats a no-generator control on the same seed.
4. Rebalance fixed costs/yields or enforce a published profitability floor (the shared external-data gap documented in [[lat.md/agent-readiness#Agent readiness audits]]), then require the continuity driver to clear it.

## Evidence

`docs/reference/scripted-year-baseline.json:14-44`; `README.md:3-7,44-48`; `scoring.ts:129-139,210-298`; `events.ts:266`; `emergency-response.ts:63-66,255-305`; `automation.ts:125-150`; `profit-opportunities.ts:205-207`; `calendar.ts:6,8`; `tick.ts:18-35`. Runtime probe unavailable (environment EIO), see folder README.
