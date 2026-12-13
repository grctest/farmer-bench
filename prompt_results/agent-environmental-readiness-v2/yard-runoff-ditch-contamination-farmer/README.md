# Yard-runoff ditch-contamination farmer - agentic readiness audit

Source audit of one narrow environmental lens: rain on an uncontained yard routes effluent
toward the ditch and raises contamination risk through a single conveyance share. Field
erosion is covered elsewhere; this audit covers yard routing.

**Overall verdict: FAIL WITH FINDINGS on the agentic loop, PASS on the helper math.** The
routing helper, conveyance share and sediment curve are correct pure functions, and the
waterway sediment path is consumed by live agronomy. But the only Night caller invokes
`runNightAutomations` without any containment input, so `yardRunoffTowardDitch` is always
false and `contained` always true: `yardRunoffRouting` can never route to the ditch, the
computed contamination risk is never consumed, and no complaint can follow. There is also
no yard containment state or tool for the agent to act on.

## Technical vs economic result

- **Technical:** helper math works; the agent-facing loop is dead at the caller. Findings:
  1 High, 2 Medium, 2 Low, all source-verified.
- **Economic:** no standing or compliance cost can be realized from yard runoff today.
  Runtime was **not re-probed**.

## Fixed setup

Seed 1 (as suggested), standard opening, 365-day horizon, read from source only. No live
model provider, no dispatcher probe, no game run.

## Index

| Document | Stage | Headline |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Orientation | No yard containment/ditch readout; drainage risk shows waterway only |
| [02-routing.md](02-routing.md) | Routing | Helper derives share from rain and containment, but the only caller hardcodes contained |
| [03-conveyance.md](03-conveyance.md) | Conveyance | Waterway conveyance/sediment is live for fields; yard mass is not linked to it |
| [04-consequence.md](04-consequence.md) | Consequence | No contamination event or complaint follows; notice-only at best |
| [05-profit.md](05-profit.md) | Profit | No realized cost; no contained-vs-uncontained counterfactual |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings | 5 findings: 1 High, 2 Medium, 2 Low |
| [verification.md](verification.md) | Verification | What was checked, how, and what was not re-probed |

## Findings by severity

- Critical: 0
- High: 1 (YRD-01 containment hardcoded at the only Night caller)
- Medium: 2 (YRD-02 no yard containment state or tool; YRD-03 contamination risk has no
  priced consequence or complaint)
- Low: 2 (YRD-04 yard mass not linked to waterway conveyance; YRD-05 no paired
  contained-vs-uncontained lens)
