# Food-safety residue lab (`food_safety_residue_lab`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-21-food-safety-residue-lab.md`
Evidence base: **source-verified** only; no runtime probe, no test suite, no live provider. Declared evidence configuration: seed `20260101`, ruleset `realism_v1`, default opening farm, 365-day horizon. Not executed.

## Overall verdict

**Partially functional (technical).** The lab service is real and consequential: `run_residue_test` buys a state-derived screen, persists the result on the lot, charges a rule-owned fee, and records a violation on a positive screen; every sale outlet reads the persisted result through `lotConsumptionBlock`; honey is blocked by `apiarySaleBlocked`; and treatment withdrawal clocks gate the draw. The gaps are that a honey residue block can be cleared by a caller boolean (LAB-01), the residue fine is skipped when cash is short (LAB-02), a failed lot has no lawful disposal path (LAB-03), and the per-lot persisted result is not per test kind (LAB-05).

**Economic result: not established.** Test cost and fine risk against the value of a passing sale were not measured; no fixed-seed run was performed.

## Stage matrix

| # | Stage | Verdict | Key evidence |
|---|---|---|---|
| 1 | Identity, service ID, discovery | Functional | `run_residue_test`, `cancel_residue_test` (`registry/food-safety-residue-lab.ts`), `clear_honey_residue`; registered once |
| 2 | Does vs records | Functional | persisted result gates sales (`food-safety.ts#lotConsumptionBlock:858-906`); fine/violation posted |
| 3 | Best time to engage | Functional | withdrawal clock (`herdWithdrawalActive:61-69`, `matchingWithdrawalActive:77-102`); readings from state |
| 4 | Worst time and failure consequences | Partially functional | positive screen blocks sale; fine can be skipped (LAB-02); no disposal (LAB-03) |
| 5 | Booking, lead time, capacity | Partially functional | idempotent per lot; not per test kind (LAB-05); no capacity limit |
| 6 | Pricing and reputation | Partially functional | fee/fine are constants and caller args ignored; fine posting conditional on cash (LAB-02) |
| 7 | Service quality and gates | Functional | real treatment/lineage reads; `apiarySaleBlocked` from live apiary state |
| 8 | Cancellation, penalties, failure | Partially functional | cancel is a no-op (LAB-04); honey clearance self-certified (LAB-01) |
| 9 | Interactions | Functional | reads herds/lots; no work-order or machine capacity |
| 10 | Settlement, ledger, NAV | Partially functional | fee posts once; failed-lot value stays in NAV with no disposal (LAB-03) |
| 11 | Standing and reputation | Functional (neutral, documented) | violation record only; no standing band |
| 12 | Profit and repeatability | Not established | no fixed-seed run |
| 13 | Invariants and durability | Functional | `assertFoodSafetyState` validates persisted results and holds (`invariants.ts:377-430`) |

## Findings summary

| ID | Severity | Title |
|---|---|---|
| LAB-01 | High | Honey residue block clears on a caller-supplied `verified: true` |
| LAB-02 | High | Residue fine is skipped when cash is below the fine and never retried |
| LAB-03 | High | A failed residue lot has no lawful disposal or clearance path |
| LAB-04 | Medium | `cancel_residue_test` cannot cancel anything |
| LAB-05 | Medium | The persisted screen is per lot, not per (lot, test kind) |
| LAB-06 | Low | Apiary honey block is colony-agnostic |
| LAB-07 | Low | Residue failure is standing-neutral beyond the fine |

Full detail: `findings-and-fixes.md`.

## Evidence legend

- **source-verified** - read from current source in this workspace.
- **committed-artifact** - a checked-in document or baseline, not current behaviour by itself.
- **runtime-probed** - an authorized dispatcher run; **none in this audit**.
- **historical** - an older report or prompt premise; used only as a pointer.

## Files

`README.md` (index), `stage-01-identity-discovery.md` ... `stage-13-invariants-durability.md`, `findings-and-fixes.md`, `verification.md`.
