# Mud trafficability machine wear — agent-readiness audit (re-audit after remediation)

Lens: mud, frost and machine wear; saturated or frozen soil blocks fieldwork, and forcing work
wears machines down. Persona: an AI agent running one fixed-seed 365-day season through the
public tool surface (no live model provider, no runtime probe in this re-audit).

**Verdict: READY-WITH-GAPS.** Trafficability is live truth that gates dispatch, forced work is
priced, and the reason string now reaches the agent. The remaining gaps are real: the work
window is only enforced at booking and resume (never on initial dispatch or while an order is
active), every non-spray/harvest operation is folded into the trafficability-gated `outdoor`
class (so hauling or constructing on frozen ground is refused), the documented GDD-on-
trafficability gate is absent from the crop tick, and four different wetness thresholds price
"too wet" differently.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Field reads expose flag, reason, WFPS and ponding; no next-fit-day projection. |
| 2 | Trafficability | [02-trafficability.md](02-trafficability.md) | The frozen/saturated block is real, but the wet half is under-exercised and GDD is not gated. |
| 3 | Work windows | [03-work-windows.md](03-work-windows.md) | Verdicts exist for every operation, but only booking/resume consult them. |
| 4 | Scheduling | [04-scheduling.md](04-scheduling.md) | Dispatch trusts the cached flag; manual resume paths are trafficability-blind. |
| 5 | Wear and fuel | [05-wear-and-fuel.md](05-wear-and-fuel.md) | Soil-driven mud/frost wear and fuel now apply to all work; thresholds and attribution diverge. |
| 6 | Consequence | [06-consequence.md](06-consequence.md) | Breakdowns, pauses and costs follow, but the wet half is rarely reached and attribution conflates causes. |
| 7 | Profit | [07-profit.md](07-profit.md) | One committed 1-day mud proxy lens; no wait-vs-force decision lens. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked detail and the
per-finding disposition of the previous audit.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (**none in this re-audit**: no tests, check chain or season
run were executed); **historical** = CHANGELOG/lat.md past change.
