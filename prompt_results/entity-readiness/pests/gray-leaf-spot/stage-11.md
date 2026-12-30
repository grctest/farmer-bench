# Stage 11 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day corn season with gray leaf spot pressure, treatment cost 3,000¢/acre, saved yield/grade, and resistance carryover; prove a second season carries state and `assertStateInvariants` holds. Report technical support and economics separately.

## Source-derived arithmetic (seed `farmbench`, catalog values)

| Quantity | Value |
|---|---|
| Corn crop value/acre | 220 bu/ac × 460¢/bu = **101,200¢** |
| corn_early crop value/acre | 195 × 460 = **89,700¢** |
| Max preventable loss at pressure 1 | 101,200 × 0.18 × 0.65 = **11,840.4¢/acre** |
| Economic threshold | 3,000 / 11,840.4 = **0.253** (corn); **0.286** (corn_early) |
| Treated loss at pressure 1 | 101,200 × 0.18 × 0.35 = **6,375.6¢/acre** |
| Full-season net benefit at pressure 1 | 11,840.4 − 3,000 = **8,840.4¢/acre** |
| Break-even yield | 3,000 / 460 = **6.52 bu/ac** |
| Grade downgrade | `diseaseFactor < 0.92` → pressure > **0.444** gives `US No. 2` |

Arithmetic uses the live model (`diseaseSeverityYieldFactor` = `1 − pressure × 0.18`), not the `pestTreatmentDecision` efficacy (GLS-12).

## Persistence and invariants

| Check | Source | Verdict |
|---|---|---|
| Pressure survives a tick | `agronomy.ts:2013` writes `infectionPressure`/`leafWetnessHours` to `cropStand`; read at harvest | pass (whole field) |
| Inoculum carries to a second corn season | `crop-zones.ts:2090-2096` reads `field.fieldHistory` same-crop count / 3 | pass |
| Profile id survives to harvest | `agronomy.ts:2111` → `crop-completion-harvest.ts:1433` | pass but wrong guild possible (GLS-01) |
| Resistance carries to a second season | `agronomy.ts:645-760` replays prior-year completed orders; streak reset at year boundary | pass |
| Invariants | `state/invariants.ts:256` `assertStateInvariants` (full hub), `:278` `assertSummaryInvariants` (ledger cash == finance cash, non-negative safe integers) run every tick in `tick.ts:83-113` | pass at source level |
| Ledger once | `weedCompletionCharges` dedupes by order tag; `settleAgronomyCharges` posts once | pass |
| Lot/NAV | lot `valueCentsPerUnit` and `grade` price every outlet; inventory valued in NAV | pass |
| Second-season loop | `fieldHistory`, work orders and `cropQuality` persist; a second corn crop re-derives pressure and resistance | source-only |

## Economic result vs technical result

- **Technical support:** graded **Partially functional** (stage-01..10). The loop is present and mostly live, with three High defects.
- **Economic result:** **not runtime-probed**. Source arithmetic shows treatment pays above ≈0.253 pressure at catalog corn value, but the persisted-profile defect can overstate the untreated loss (GLS-01) and the zoned path can erase it (GLS-02), so a fixed-seed 365-day economic outcome was not verified.

## Status

- Evidence class: `source-verified` only; runtime not probed.
- Outcome: **Not verifiable** for end-to-end repeatable viability; arithmetic and invariants exist at source level.
