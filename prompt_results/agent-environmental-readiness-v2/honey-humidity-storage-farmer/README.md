# Honey-humidity-storage farmer readiness audit

Agentic-readiness audit of FarmBench under the storage-quality lens: warm humid storage downgrades honey, cool storage crystallizes it, and residue holds force processing.

Overall verdict: **Partially functional.**

Verdict after enhancement pass: Partially functional -> Partially functional (unchanged). Enhancement pass counts: 3 confirmed, 1 corrected, 0 invalidated, 1 new (NEW-01, Medium); severity totals 0 Critical, 0 High, 2 Medium, 3 Low. Runtime not re-probed.

Storage quality is real and consequential: the nightly engine rolls storage temperature and humidity from actual weather, `dryStorageSuitability` prices warm/humid/crystallizing conditions, residue and treatment withdrawals block harvest and stamp a hold on the lot, and graded lots settle through the buyer-channel gate. The loop has gaps: the `manage_bees storage` action accepts caller-supplied climate and broadcasts it to every colony with no infrastructure cost, the observation alert and the action disagree on default storage climate, and `honeyGrade` itself ignores temperature/humidity.

Technical result: all seven stages are wired. Economic result: a fixed-seed 365-day profitability comparison was **not re-probed**.

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Stage index

| Stage | Document | Gate summary |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Exposed/Observable |
| 2 Harvest capacity | [stage-2-harvest-capacity.md](stage-2-harvest-capacity.md) | Functional |
| 3 Storage conditions | [stage-3-storage-conditions.md](stage-3-storage-conditions.md) | Functional, caller-overridable |
| 4 Weather linkage | [stage-4-weather-linkage.md](stage-4-weather-linkage.md) | Partially wired |
| 5 Residue holds | [stage-5-residue-holds.md](stage-5-residue-holds.md) | Functional |
| 6 Sale and grade | [stage-6-sale-grade.md](stage-6-sale-grade.md) | Functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable without probe |

## Findings summary

See [findings-and-fixes.md](findings-and-fixes.md). Counts: Critical 0, High 0, Medium 1, Low 3.

## Design docs consulted

- `lat.md/livestock.md`, `lat.md/enterprise-economics.md`, `lat.md/weather.md`
- `lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`
- `README.md`

## Verification

See [verification.md](verification.md).
