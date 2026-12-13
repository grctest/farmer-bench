# Open-air staged-grain exposure farmer - agentic readiness audit

Source audit of one narrow environmental lens: harvested grain left staged outdoors
overnight should suffer uncovered and vermin multipliers plus wet-bin spoilage rather than
sitting inert between field and bin. Drydown is covered elsewhere; this audit covers
staging exposure.

**Overall verdict: PASS WITH FINDINGS, one High caveat confirmed.** The Night shrink is
live: `grainNightShrinkLoss` is called by the market Night pass, it applies
`OPEN_AIR_UNCOVERED_MULTIPLIER` and `OPEN_AIR_VERMIN_MULTIPLIER` to every unstored grain
lot, it mutates quantity, value and grade, and it posts one realized loss to the ledger.
The High defect is that there is no staged-lot cover or vermin state and no tool to change
either: the multipliers are hard-wired constants, not persisted stage state. Staged lots
are also weather- and duration-blind, and the agent-facing risk readout disagrees with the
Night writer.

## Technical vs economic result

- **Technical:** reachable and mutating. Findings: 1 High, 3 Medium, 3 Low, all
  source-verified.
- **Economic:** every unstored grain lot loses about 0.21% of quantity per Night
  (0.001 exposure rate x 1.5 uncovered x 1.4 vermin), rounded to whole bushels. No rain
  dependence and no covered counterfactual exist, and runtime was **not re-probed**.

## Fixed setup

Seed 1 (as suggested), current ruleset, standard opening, 365-day horizon, read from source
only. No live model provider, no dispatcher probe, no game run.

## Index

| Document | Stage | Headline |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Orientation | No staged-lot cover field; staged vs stored not distinguished; next-day spoilage estimate is wrong for staged lots |
| [02-exposure.md](02-exposure.md) | Exposure | Multipliers applied, but hard-wired constants rather than persisted stage state; no covering or baiting path |
| [03-wet-bin.md](03-wet-bin.md) | Wet bin | Hourly wet-bin rate works for stored lots; staged damp grain bypasses it |
| [04-night-writer.md](04-night-writer.md) | Night writer | Loss is posted once per Night, lot is regraded; readout does not agree with the writer |
| [05-profit.md](05-profit.md) | Profit | Real bushel loss reachable; rain/covered counterfactual impossible; small lots round to zero |
| [findings-and-fixes.md](findings-and-fixes.md) | Findings | 7 findings: 1 High, 3 Medium, 3 Low |
| [verification.md](verification.md) | Verification | What was checked, how, and what was not re-probed |

## Findings by severity

- Critical: 0
- High: 1 (OAS-01 no staged cover/vermin state or tool)
- Medium: 3 (OAS-02 rain not priced; OAS-03 damp staged grain bypasses wet-bin; OAS-04
  readout disagrees with Night writer and staged lots are unlabelled)
- Low: 3 (OAS-05 hours staged ignored; OAS-06 sub-bushel rounding; OAS-07 no covering
  counterfactual / no staged-lot staging delay)
