# Revenue-protection-guarantee farmer

Narrow sales lens: the calibrated RMA revenue-protection profile should turn projected
price, harvest price and APH into a single authority-bound indemnity that reaches cash.

Fixed evidence setup: seed `1` (persona example), current ruleset, opening scenario
"standard diversified farm", horizon 365 days. Nothing was run; claims are
**source-verified** unless labelled otherwise. Runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical result:** the RMA profile is live at enrollment, the loss-report workflow
  applies the 72-hour / Dec-10 timeliness rule, and the day-365 Night pass posts a balanced
  cash indemnity once per policy year. But APH is a fixed catalog constant
  (`aphYieldFromHistory` has no caller), the harvest price is a fixed catalog constant rather
  than the realized market price, and `insurancePremium` is a published calculator with no
  internal caller.
- **Economic result:** an indemnity does reach cash, but it is not a market-bound revenue
  guarantee: there is no projected-price floor, and unharvested standing acres count as zero
  actual yield, so the maximum indemnity can be collected while the crop remains an asset.

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-authority.md](stage-2-authority.md) | Authority |
| [stage-3-aph-basis.md](stage-3-aph-basis.md) | APH basis |
| [stage-4-timeliness-dedupe.md](stage-4-timeliness-dedupe.md) | Timeliness and dedupe |
| [stage-5-outcome.md](stage-5-outcome.md) | Outcome |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Evidence and limits |

## Design references

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`
- `lat.md/information-programs.md#Insurance`
- `lat.md/finance-night.md#Insurance and payroll`
- `lat.md/validity-evidence.md`
- `lat.md/finance.md#Ledger`

## Finding counts

Critical 0 · High 2 · Medium 2 · Low 2

## Enhancement pass

Verdict re-derived from current source: **Partially functional -> Partially functional**
(unchanged - all six original findings reproduced, none invalidated).

Counts: 6 confirmed / 0 corrected / 0 invalidated / 2 new (Medium 1, Low 1).
Enhanced totals: Critical 0 · High 2 · Medium 3 · Low 3. Runtime behaviour was
**not re-probed**; every claim remains source-verified.
