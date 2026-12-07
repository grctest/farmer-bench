# Contract/derivatives marketer audit (V35)

Persona: elevator-contract marketer whose edge is price locking (HTA, basis,
min-price, rolls/cancels, buyer defaults, receivables, options as a pure hedge).
Holds no co-op equity, earns no patronage, runs no livestock.

## Fixed evidence setup

- seed: `42`
- rulesetId: current ruleset (repo default; not re-probed)
- opening scenario: `standard diversified farm`
- horizon: `365` days
- runtime: **not re-probed** (no dispatcher probe authorized)

## Verdict

**Overall: Partially functional.**

- Technical: **Partially functional.** Contract signing prices from the engine
  mark with clamped floors/basis and fees; option settlement is once-only and
  ignores caller marks. The advertised physical-grain hedge constraint is not
  enforced.
- Economic: **Not verifiable.** No fixed-seed 365-day run.

## Stage index

| Stage | Document | Summary |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Market/contract/position reads |
| 2 Locking price | [stage-2-locking-price.md](stage-2-locking-price.md) | Forward/HTA/basis/min-price |
| 3 Living with contracts | [stage-3-contract-lifecycle.md](stage-3-contract-lifecycle.md) | Roll/cancel/force majeure |
| 4 Collection | [stage-4-collection.md](stage-4-collection.md) | Receivables/defaults/appeals |
| 5 Options hedge | [stage-5-options-hedge.md](stage-5-options-hedge.md) | Open/settle, no physical constraint |
| 6 Plans and forecasts | [stage-6-plans-forecasts.md](stage-6-plans-forecasts.md) | Plans, forecasts, calibration |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Economics unproved |

Findings: [findings-and-fixes.md](findings-and-fixes.md) ·
Method: [verification.md](verification.md)

## Counts

- Critical 0, High 0, Medium 1, Low 2.
