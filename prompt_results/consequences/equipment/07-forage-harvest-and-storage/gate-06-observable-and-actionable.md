# Gate 6 — Observable and actionable

**Gate verdict: PASS for cut window, moisture, combustion, storage, feed cover, bale block and breakdown; PARTIAL for baler calibration and cleaning; the test/cover alerts resolve.**

## Observation inventory (source-verified)

| Consequence | Observation | Fields | Source |
|---|---|---|---|
| Cut window | `forageCutWindow` in observation/status (3-day dry window) | canCut, detail | [[src/farmbench/engine/forage.ts#forageCutWindow]] |
| Wet bale / combustion | `FORAGE_COMBUSTION` notice; `unsaleable`/`heatingRisk` in status | kg lost, lot, action | forage |
| Sale block | `WET_BALING_COMBUSTION_RISK` at `sell_forage` | lot, reason | markets tool |
| Storage full | `FORAGE_BALE_BLOCKED` with `blockedCode`, next storage, enabling tool; order requeued | full | forage, scheduler |
| Feed cover | `FORAGE_FEED_COVER_SHORTFALL`; `coverDaysRemaining` | shortfall, purchased kg, cents | forage, observe |
| Lab test | Pending test then RFV on the lot | result day | forage |
| Calibration | `BALER_UNCALIBRATED` notice when the *windrow working machine* (baler) is overdue; but settlement reads the tractor (P7-01) | inconsistent | machinery-system |
| Mulcher calibration | **no notice** (no branch) | n/a | machinery-system |
| Cleaning fouling | **no status or notice** | n/a | machinery-logistics |
| Breakdown/service | pause reason, `SERVICE_DUE`, `MACHINE_GROUNDED` | yes | machinery-system |

## Gaps

- The baler notice and the baler settlement can disagree because they resolve different machines (P7-01).
- Mulcher calibration and implement fouling are not observable.
- Combustion-risk structures cannot be cleaned (shared P6-01).

## Evidence

Source-verified. Agent observability: **not re-probed**.
