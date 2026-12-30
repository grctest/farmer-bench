# Prompt: The risk-first / insurance-and-survival farmer

Audit of FarmBench's agentic readiness for the **defensive, risk-first farmer** strategy: buy crop/non-crop cover, file claims and appeals on time, use disaster aid and emergency playbooks, keep upkeep/debt/payables current, and reach day 365 solvent.

Re-derived from current source on 2026-12-28 (`prompts/scenario-prompts/16-risk-first-insurance-farmer.md`). No source, test, catalog, config or `lat.md/` file was modified.

## Run frame used for evidence

- **Seed**: fixed seed `1` (documented target; no live dispatcher run was executed).
- **Ruleset**: default `standard`.
- **Opening scenario**: default `createRun({ seed: '1' })` — year index 0, day 1, morning, standard difficulty.
- **Horizon**: 365 crop days, 4 phases/day (morning/afternoon/evening/night), 1,460 ticks.
- **Provider**: none. No live model provider was invoked (operator authorization was not given).

## Evidence classes

- `source-verified` — read from the current `src/` and `lat.md/` tree in this pass.
- `committed-artifact` — read from committed tests/baselines in this pass; **not re-executed**.
- `historical` — prior evidence only (`prior/` audits); never used to establish current status.
- `runtime-probed` — **none**. No argument was supplied to run a fixed-seed public-dispatcher probe, so runtime behaviour is not re-probed.

## Verdict

**Partially functional** (source-only verdict).

- **Technical support**: **Partially functional.** All seven stages are registered and structurally wired end-to-end (public tool → handler → engine mutation → Night caller → observation → ledger/NAV), with four confirmed source-level defects in the risk loop: the denial→appeal recovery path is unreachable inside a 365-day season (High), the payable wall understates the crop-insurance premium by the subsidy share (High), document closure accepts a proof-of-loss id the claim gate rejects (Medium), and prevented planting is whole-farm with a broken policy-id recomputation (Medium).
- **Economic result**: **Not verified.** Survival and profitability for this persona on seed 1 were not measured; no runtime probe or model run was performed. Generic reference profitability does not establish this persona.

## Findings summary

| ID | Severity | Finding | Primary symbol |
|---|---|---|---|
| F-RF-01 | High | Crop-claim denial only exists on day-365 Night, so `appeal_insurance_denial` cannot be used inside a 365-day season | `insuranceSettlementNight`, `findInsuranceClaimDenial` |
| F-RF-02 | High | Payable wall re-applies the subsidy to the already producer-paid crop premium | `upcomingObligationItems` |
| F-RF-03 | Medium | `close_program_documents` accepts `proof_of_loss_<crop>`; the claim gate only accepts `proof_of_loss:<crop>` | `unbackedCropProofs`, `proofOfLossCrop` |
| F-RF-04 | Medium | Prevented-planting block is whole-farm for the crop and ignores `yearIndex` | `preventedPlantingAcresBlock` |
| F-RF-05 | Medium | Prevented-planting settlement recomputes the guarantee by splitting the dedupe key on `-` (breaks default `POL-1`) | `settleDuePreventedPlanting` |
| F-RF-06 | Medium | FSA signup window (259–345, declared calendar day-of-year) is compared to the run-day clock (59-day shift) | `fsaSignupOpen`, `fsaElectionDeadlineFor` |
| F-RF-07 | Low | Extended disaster programs treat any policy record as "insured" rather than active cover | `apply_grant` |
| F-RF-08 | Low | `INSURANCE_CLAIM_LATE` is a `rejected` tool status even though the claim was recorded | `toolStatusForCode` |
| F-RF-09 | Low | Incident deadline keys are off by one deadline period | `advanceIncidentsNight` |
| F-RF-10 | Low | Non-acreage compliance filing days (`insurance_sales_closing`) are not year-scoped | `complianceFiledDay` |

Full details, exact fixes and regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-coverage.md](stage-2-coverage.md)
- [stage-3-prevention-and-obligations.md](stage-3-prevention-and-obligations.md)
- [stage-4-incident-response.md](stage-4-incident-response.md)
- [stage-5-claims-and-aid.md](stage-5-claims-and-aid.md)
- [stage-6-settlement-and-solvency.md](stage-6-settlement-and-solvency.md)
- [stage-7-outcome-and-repeatability.md](stage-7-outcome-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Stage verdicts (technical support)

| Stage | Verdict | Notes |
|---|---|---|
| 1 Orientation | Fully functional | All 8 reads resolve, are phase `*`/M-A-E exposed, and publish deadlines/enabling tools |
| 2 Coverage | Partially functional | Enrollment and acreage gating work; F-RF-02 (payable wall) and F-RF-05 (PP recompute) |
| 3 Prevention and obligations | Partially functional | Upkeep/PPE/payroll/tax/labour filing change realized risk or penalties; F-RF-02, F-RF-06 |
| 4 Incident response | Fully functional | Playbooks, costs, deadlines, escalation and capped loss charge verified in source; F-RF-09 (Low) |
| 5 Claims and aid | Partially functional | State-derived evidence and dedupe work; F-RF-01 (appeal unreachable), F-RF-03, F-RF-04, F-RF-07 |
| 6 Settlement and solvency | Partially functional | Once-only postings and bankruptcy gates verified; F-RF-02 wall understatement |
| 7 Outcome and repeatability | Not verifiable | No runtime probe; source supports repeat cycle in principle but F-RF-01/F-RF-05/F-RF-10 affect second-cycle behaviour |

