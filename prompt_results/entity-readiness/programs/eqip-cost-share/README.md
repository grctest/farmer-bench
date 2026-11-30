# EQIP cost-share (`eqip`) — current-source audit (re-run)

## Verdicts

| Dimension | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — a single `apply_grant` handler reaches `evaluateExtendedProgram`, enforces day-336 deadline, document/stacking/conservation/preapproval codes, creates a unique state-bound id and posts a one-time Night receivable. Residuals: caller-declared practice cost and approval flags, and a rate/lag that diverge from the published calibrated band. |
| Economic viability | **Not verifiable** — no fixed-seed dispatcher probe authorized; the tool rate is outside the calibrated band. |

## Frame / evidence labels

Seed **7**, ruleset `standard`, default opening (owned eligible field, no program applications, positive cash), horizon 365 days / 1460 ticks. **source-verified** = direct `src/farmbench/**` read; **committed-artifact** = `lat.md/*.md`, README, CHANGELOG; **runtime-probed** = none; **historical** = prior reports. No dispatcher probe, `bun test`, check chain or live provider. Runtime **not re-probed**.

## Live authority (source-verified)

- `COST_SHARE_DEFINITIONS.eqip` (`tools/registry/programs.ts:117-129`): `kind: 'cost_share'`, `deadlineDay: 336`, `paymentLagDays: 45`, `poolCents: 5,000,000`, `rateCentsPerAcre: 4,500`, `costSharePct: 50`, `requiresApprovalBeforePractice: true`, `conservationRequired: true`, `conflictsWith: ['crp']`.
- `evaluateExtendedProgram` (`engine/programs.ts:367-444`) enforces invalid-application, deadline, missing-document, stacking conflict, practice-before-approval, conservation and funds gates; `extendedProgramPaymentCents` (`:447-460`) returns `min(eligibleCost × 50%, acres × 4,500)`.
- `programStackingConflict` (`:74-101`) includes `eqip:crp` and `crp:eqip`; `apply_grant` checks it both before the definition lookup and inside `evaluateExtendedProgram` (`programs.ts:468-506`).
- Settlement: `grantReceiptsNight` (`finance/transfers-night.ts:204-267`) posts the due `grant_payment` once.

## Top findings

| ID | Sev | Summary |
|---|---|---|
| EQ-01 | High | Tool rate 4,500¢/acre and 45-day lag diverge from calibrated `CALIBRATED_PROGRAMS.eqip` band 3,400–4,200¢/acre and 60–120-day lag |
| EQ-02 | High | Practice cost is caller-declared (`eligibleCostCents`) with no state-backed practice-cost record |
| EQ-03 | Medium | Preapproval and conservation compliance are caller booleans; conservation defaults true when the argument is omitted |
| EQ-04 | Medium | No persisted preapproval record/tool; `PRACTICE_BEFORE_APPROVAL` can be sidestepped by declaring `approved: true` |

## Now-fixed (prior claims that no longer reproduce)

- “EQIP is advisory-only / no state-bound application” — **resolved**: `apply_grant` writes `programsState.applications` + funds and a uniquely id'd scheduled item (`programs.ts:525-564`).
- “CRP stacking conflict not enforced” — **resolved**: `programStackingConflict` has `eqip:crp`/`crp:eqip` (`:91-92`) and `apply_grant`/`enroll_crp` both call it.
- “no real gates” — **resolved**: `evaluateExtendedProgram` returns `PRACTICE_BEFORE_APPROVAL`, `CONSERVATION_NONCOMPLIANCE`, `PROGRAM_CONFLICT`, `DEADLINE_PASSED`, `MISSING_DOCUMENT`, `FUNDS_EXHAUSTED` (`engine/programs.ts:389-443`).

## Stage index

| # | File | Bottom line |
|---|---|---|
| 1 | [stage-01-program-identity.md](stage-01-program-identity.md) | PARTIAL (EQ-01) |
| 2 | [stage-02-preapproval.md](stage-02-preapproval.md) | PARTIAL (EQ-03, EQ-04) |
| 3 | [stage-03-conservation-gate.md](stage-03-conservation-gate.md) | PARTIAL (EQ-03) |
| 4 | [stage-04-stacking-conflict.md](stage-04-stacking-conflict.md) | PASS |
| 5 | [stage-05-payment-provenance.md](stage-05-payment-provenance.md) | PARTIAL (EQ-01, EQ-02) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** EQ-01 (published rate band) and EQ-02 (caller-declared practice cost) remain High/OPEN; no runtime probe.
- **Resolved since prior audit:** 1 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 3 finding group(s): EQ-01; EQ-02; EQ-03/EQ-04.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
