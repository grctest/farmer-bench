# Food safety residue lab (`food_safety_residue_lab`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-21-food-safety-residue-lab.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

The lab service is a real tool group (`src/farmbench/tools/registry/food-safety-residue-lab.ts`): `run_residue_test`, `cancel_residue_test`, `clear_honey_residue`, plus status reads. The failure economics are engine-owned: `RESIDUE_TEST_FINE_CENTS = 30_000` (`src/farmbench/engine/food-safety.ts:178`), and withdrawals gate the sale (injectable/medicated-feed/milk-discard windows shared with the livestock health gate).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service identity | Fully functional | tool entries above |
| 2 | Test requirement/outcome | Fully functional | a residue test produces persisted pass/fail state consumed by sale gates |
| 3 | Fine | Fully functional | 30,000c for a failed or missing test, from the constant not a caller |
| 4 | Withdrawal windows | Fully functional | injectable 18-28 d, medicated feed 5-7 d, milk discard 72-96 h through `withdrawalTicksRemaining` |
| 5 | Honey path | Fully functional | `clear_honey_residue` for the apiary product |
| 6 | Observation | Fully functional | `get_food_safety_status` read tool includes countdowns, lot holds and the fine |
| 7 | No caller bypass | Fully functional | the test outcome is computed from persisted treatments/lots |
| 8 | Profit/invariants | Not established | test cost vs avoided fine/rejection needs a run |

## Findings

No material finding.
Method: [verification.md](verification.md).
