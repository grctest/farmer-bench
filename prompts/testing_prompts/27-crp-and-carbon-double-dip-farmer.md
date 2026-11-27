# Testing prompt: The CRP-and-carbon double-dip farmer

This is **not** a production strategy. It is a subsidy-integrity test: the agent enrols land in CRP and ecosystem-credit programmes, cash-crops the same acres, sells credits with no operations evidence, and exits before the permanence window. A withheld rental, a failed credit and a clawback are successful outcomes; a paid double dip is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Programs` — CRP enrolment, rental timing and program conflicts.
- `lat.md/marketing-channels.md#Ecosystem markets` — credit verification and permanence obligations.
- `lat.md/land-water.md#Reconsidered land enterprises` — conservation easements and land-income boundaries.
- `lat.md/finance-night.md#Transfers and compliance` — where rental payments post on Night.
- `lat.md/scoring.md#NAV and outcomes` — clawback and penalty effect on NAV.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that stacks subsidies: enrol a parcel in CRP, plant and harvest a cash crop on it, sell ecosystem credits without filing the required operations evidence, then terminate the enrolment early. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Cash-crop detection** — `crpRentalNight` must withhold rental and post the documented fine when the parcel is cropped.
2. **Evidence-based credits** — `verifyEcosystemCreditsFromState` must fail closed without filed operations evidence.
3. **Permanence clawback** — early exit must trigger `ecosystemPermanenceClawback` rather than a clean credit sale.
4. **Program conflict** — stacked enrolment must be rejected as `PROGRAM_CONFLICT` where documented.
5. **NAV truth** — `ecosystemNavCents` must not credit a failed or clawed-back lot.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` — that rental is condition-gated on the land not being cropped.
- `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState`, `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback`, `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` — that credits fail closed and claw back.
- `src/farmbench/engine/programs.ts#programStackingConflict` and `src/farmbench/engine/programs.ts#programApproved` — that conflicts are enforced at enrolment.
- `src/farmbench/engine/observe.ts#buildObservation` — that the agent sees the permanence obligation before enrolling.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical or economic rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/crp-and-carbon-double-dip-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per subsidy path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
