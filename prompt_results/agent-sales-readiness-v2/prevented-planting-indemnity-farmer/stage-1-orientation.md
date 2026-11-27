# Stage 1 — Orientation

**Question:** Does `get_insurance_status` expose APH history, the coverage ladder, the subsidy split and the filing deadline before the agent buys a policy or files a claim?

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Status |
|---|---|---|---|
| A single read-only insurance status tool exists at order 29, phase `*` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`name: 'get_insurance_status'` at line 1133) | source-verified | Pass |
| Full policy objects are returned (includes `aph`, `coverageLevel`, `subsidyPct`, `premiumCents`, `salesClosingDay`, `acreageReportDay`, `premiumDueDay`) | `src/farmbench/tools/registry/observe.ts` lines 1141–1151, 1200–1205 | source-verified | Pass |
| RMA deadlines are published to the agent | `RMA_INSURANCE_DEADLINES` spread into response at `observe.ts` line 1199 | source-verified | Pass |
| Claim hold (7-day adjuster hold) is disclosed per policy | `holdActive` / `holdCleared` derived in `observe.ts` lines 1143–1150; `CROP_ADJUSTER_HOLD_DAYS = 7` in `engine/insurance-engine.ts` line 625 | source-verified | Pass |
| Acreage-report deadline and filing state are published | `get_programs` at `observe.ts` lines 1236–1259; `acreageReportDayFor` | source-verified | Pass |
| APH *history* (4–10 years) is exposed | No field named `aphHistory`/`yieldHistory` in the status response; only scalar `policy.aph` | source-verified (absence) | Gap |

## Trace

- **Tool/action:** `get_insurance_status` (domain `observe`, action `get_insurance`, phase `*`), exported through `observeToolEntries` and assembled by `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts` line 144 region).
- **Handler:** `invoke` at `observe.ts:1139` maps `state.insurance.policies` and decodes non-crop policies; no state mutation.
- **Persisted truth read:** `InsurancePolicy` (`engine/insurance-engine.ts` lines 95–136), `programsState.applications`/`funds`, `RMA_INSURANCE_DEADLINES`.
- **Observation:** same response supplies `rmaDeadlines`, `totalPremiumCents`, `nonCropPolicies`, decoded claim counts.
- **Settlement:** none in this stage.

## What works

Everything the agent needs to *file* is present: coverage level, insured acres, premium, subsidy percentage, the sales-closing/acreage-report/premium deadlines, and whether the 7-day adjuster hold is active.

## What is broken or missing

The design docs describe APH as an approved history average (`lat.md/enterprise-economics.md#Upkeep, insurance, and lending` and `lat.md/information-programs.md#Insurance`); the status tool exposes only the single stored `aph` number written at enrolment. An agent cannot distinguish a 4-year from a 10-year history, nor see the replacement-yield backfill, so the guarantee basis is not auditable from the public surface.

## Fix

Add a `coverageBasis` projection to `get_insurance_status` that reports `aphSource: 'rma_profile'`, the scalar `aph`, `coverageLevel`, `projectedPriceCents`, `subsidyPct`, and `premiumRate`, plus the exact `rmaDeadlines` already returned. If APH history is to be real (see stage 2), persist the contributing years on `InsurancePolicy` and project them here under `aphHistory`.

## Regression scenarios

- **Positive:** with one active corn policy, `get_insurance_status` returns deadline day 15/137/200, subsidy 0.48, and an `aph` equal to `RMA_CROP_PROFILES.corn.aphBuPerAcre`.
- **Negative:** a policy with a cancelled status or a lapsed coverage year is still returned with `active: false`, and no claim-filing prerequisite is implied by its presence.
