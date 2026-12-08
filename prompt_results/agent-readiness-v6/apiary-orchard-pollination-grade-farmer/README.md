# Apiary-to-orchard pollination-grade farmer — audit index

Narrow strategy: rented colonies are the critical input to a perennial fruit block; bloom overlap or a bloom-spray breach is supposed to change fruit grade and the apiary fee.

## Overall verdict: Partially functional

- Verdict: original verdict -> enhanced verdict: **Partially functional -> Partially functional**.
- **Enhancement pass:** 2 confirmed, 0 corrected, 0 invalidated, 1 new (NEW-01 Critical).
- Technical support: the apiary contract, hive placement, bloom-overlap and settlement paths exist and are wired through public tools. Three material seams are incomplete: standard perennial blocks cannot bear inside a 365-day horizon, a bloom-spray breach docks the apiary fee and beekeeper standing but never docks the fruit grade, and cancelling then re-accepting a pollination contract repeats the booking deposit.
- Economic result: **not re-probed**. No dispatcher probe was authorized. A 365-day run of this strategy cannot be shown profitable from source alone; source arithmetic shows a newly established apple/grape/peach/cherry block cannot repay establishment cost within the scored year.

## Fixed setup

- Seed: 42
- Ruleset: current single ruleset (README "Rulesets")
- Opening scenario: standard diversified farm
- Horizon: 365 days
- Runtime: not re-probed (no authorized dispatcher probe; no live model/provider run).

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Contract | [stage-contract.md](stage-contract.md) | Partially functional (NEW-01) |
| 2 Placement | [stage-placement.md](stage-placement.md) | Fully functional |
| 3 Bloom overlap | [stage-bloom-overlap.md](stage-bloom-overlap.md) | Partially functional (F106-01) |
| 4 Spray breach | [stage-spray-breach.md](stage-spray-breach.md) | Partially functional (F106-02) |
| 5 Settlement | [stage-settlement.md](stage-settlement.md) | Fully functional |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md): 2 Medium (F106-01, F106-02); 1 Critical (NEW-01, same root cause as canonical F100-03).

## Verification

See [verification.md](verification.md) for queries, evidence classes and what was not verified.
