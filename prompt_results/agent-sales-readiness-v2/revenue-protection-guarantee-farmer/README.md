# Revenue-protection-guarantee farmer

Narrow sales lens: the calibrated RMA revenue-protection profile should turn projected
price, harvest price and APH into a single authority-bound indemnity that reaches cash.

Fixed evidence setup: seed `1` (persona example), current ruleset, opening scenario
"standard diversified farm", horizon 365 days. No dispatcher probe, harness run, test
suite or live model provider was used. Every claim below is **source-verified** from the
current tree; runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical result:** the RMA profile is live at enrollment (price, APH, premium and
  deadlines are catalog-derived and caller overrides are ignored), a loss report applies
  the 72-hour / Dec-10 rule plus a 7-day adjuster hold, and the day-365 Night pass posts a
  balanced cash indemnity at most once per policy year. The prevented-planting path
  settles separately through the Night sweep.
- **Economic result:** the "revenue" guarantee is not market-bound. The harvest price is
  a static catalog constant with no projected-price floor, and a crop left standing at
  year end is counted as planted acres with zero harvested bushels, so the maximum
  indemnity is payable while the standing crop stays in NAV and remains harvestable next
  year. That is an indemnity without a realized loss.

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-authority.md](stage-2-authority.md) | Authority |
| [stage-3-aph-basis.md](stage-3-aph-basis.md) | APH basis |
| [stage-4-timeliness-dedupe.md](stage-4-timeliness-dedupe.md) | Timeliness and dedupe |
| [stage-5-outcome.md](stage-5-outcome.md) | Outcome |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | Evidence, limits and queries |

## Design references

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`
- `lat.md/information-programs.md#Insurance`
- `lat.md/finance-night.md#Insurance and payroll`
- `lat.md/validity-evidence.md`
- `lat.md/finance.md#Ledger`

## Finding counts

Critical 1 · High 1 · Medium 4 · Low 6

Key seams: `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`,
`src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`,
`src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES`.
