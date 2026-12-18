# Dryland / water-limited stress farmer - testing-readiness record

Prompt: `prompts/testing_prompts/08-dryland-water-limited-stress-farmer.md` (file 8 of 15).

## Scenario

- Fixed seed `1`; re-run against the current refactored tree.
- One crop year; the binding constraints are water rights, well capacity, frost gates and drainage rather than capital or labour.
- Evidence labels this run: `runtime-probed` (water status / purchase / well test through the `play` CLI), `source-verified (file:line)`, `committed-artifact` (reference baseline context).

## Documents

| Document | Covers |
|---|---|
| [rights-and-sensing.md](rights-and-sensing.md) | water rights, well capacity, feasibility, caller-input authority, sensing |
| [scheduling-drainage-frost.md](scheduling-drainage-frost.md) | irrigation scheduling, VRI, tile drainage, power, frost/winterisation/burst |
| [yield-insurance-profit.md](yield-insurance-profit.md) | water stress to yield, insurance/prevented planting, profit reachability |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes |
| [verification.md](verification.md) | probes executed and not executed |

## Overall verdict

**Technically: the water limit is real, enforced and mostly perceivable - but the status readout and the feasibility gate do not agree.** Annual volume, well flow, stage weights, drought cuts, one shared order-time gate, VRI bounds, sensor drift, frost/winterisation pricing and the ET-deficit yield path are all present and state-derived. The defects are read-side honesty: at opening the status reports no right/well and 0 mm capacity even though feasibility will lazily create a 25 ML right and a ~47.6 LPM well; the status `remainingLitres` ignores persisted curtailment and `wellCapacityMmAtAcres` ignores water already pumped today, so it can promise more water than the gate will allow.

**Economically: not settled.** A dryland year is not shown to be a dead end, but it is not shown survivable either. 25 ML over 40 acres is ~154 mm; the implied default well (~47.6 LPM) delivers only ~0.42 mm/day over 40 acres, while a one-year river right costs 282,000c and delivers ~315 LPM (~2.8 mm/day, 80 ML). Without buying a right the irrigation lever is nearly inert; whether rain plus a bought right carries a season needs an executed run, which was not done (full scored runs are out of scope in this re-run).
