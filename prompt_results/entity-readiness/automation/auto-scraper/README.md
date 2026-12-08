# Auto scraper (`auto_scraper`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/automation-03-auto-scraper.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional.** Technical plumbing is complete (purchase gate, rule binding, Night execution, power, condition/service, observation), but the effect itself is not a benefit: `autoScraping` multiplies each scoped herd's `manureKg` by 0.6 and applies no hygiene, health or storage credit. Since manure is a nutrient asset and the Night handling charge is per head, not per kg, the asset destroys 40% of manure value each night it runs.

- Economic result: **not established and likely negative** from source (4,000,000c capital + 240,000c/yr service to lose manure value), unless manure overflow avoidance is worth more - which is not modelled in this branch.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Purchase and scale gate | Fully functional | [stage-01-purchase-scale.md](stage-01-purchase-scale.md) |
| 2 | Rule setup and enabling tools | Fully functional | [stage-02-rule-binding.md](stage-02-rule-binding.md) |
| 3 | Night execution and advisory trap | Fully functional | [stage-03-night-execution.md](stage-03-night-execution.md) |
| 4 | Effect on persisted state | **Not functional as a benefit** | [stage-04-effect.md](stage-04-effect.md) |
| 5 | Condition decay and service | Fully functional | [stage-05-condition-service.md](stage-05-condition-service.md) |
| 6 | Power and load | Fully functional | [stage-06-power.md](stage-06-power.md) |
| 7 | Interaction with the enterprise | Partially functional | [stage-07-enterprise.md](stage-07-enterprise.md) |
| 8 | Observation and alerts | Fully functional | [stage-08-observation.md](stage-08-observation.md) |
| 9 | NAV and repeatability | Partially functional | [stage-09-nav-repeatability.md](stage-09-nav-repeatability.md) |
| 10 | Failure modes and recovery | Fully functional | [stage-10-failure-modes.md](stage-10-failure-modes.md) |
| 11 | Profit and invariants | Not established (economic) | [stage-11-profit.md](stage-11-profit.md) |

Findings: 2 (0 Critical, 1 High, 0 Medium, 1 Low) - [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Enhancement pass

Verdict unchanged: **Partially functional -> Partially functional** (source re-verified; no runtime probe). Counts: **2 confirmed, 1 corrected, 0 invalidated, 1 new**. AS-F01 and AS-F02 are confirmed; the stage-09 "resale not traced" claim is corrected (`sell_automation` is live). New: a shared `overnight_work_continuation` rule kind binds only the first matching asset. See [findings-and-fixes.md](findings-and-fixes.md#new-findings-enhancement-pass).
