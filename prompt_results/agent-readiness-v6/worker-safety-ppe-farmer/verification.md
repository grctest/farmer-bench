# Verification

## What was verified

- Labour-compliance and PPE engine source: `src/farmbench/engine/labour-compliance.ts`
  (filings, obligations, PPE stock, hazard factor, Night sweep).
- Night injury inputs: `src/farmbench/engine/labor-system.ts:215-276,789-809` uses actual
  worked hours, live weather heat factor and `ppeStatus(state).factor`.
- Safety rates: `src/farmbench/engine/safety-system.ts` (`safetyIncidentRate`,
  `heatInjuryFactor`, `ergonomicInjuryRate`, `workerStrainExposure`).
- Confined-space entry is caller-independent: `src/farmbench/engine/bin-entry.ts:51-78`
  ignores caller oxygen/harness/observer attestations.
- No opening-scenario initializer creates `extendedSystems.labourCompliance` (grep over
  `src/farmbench/engine`), which is the basis of WSP-01.
- WSP-7 lead: the opportunity catalog now has `safety_training` and `buy_ppe` conditions
  (`src/farmbench/engine/profit-opportunities.ts:692-704`), so the prior "no safety/PPE
  opportunity" note is stale.

## What was not verified

- No fixed-seed 365-day dispatcher run; runtime is **not re-probed**.
- Protected-vs-unprotected crew economics are **not established**.
- I did not run `bun test`, the check chain, a model provider or the lat CLI.

## Queries used

- `grep "labourCompliance" src/farmbench/engine`
- `grep "workerStrainExposure|ergonomicInjuryRate|heatInjuryFactor" src/farmbench`
- `grep "safety|ppe|PPE|certif" profit-opportunities.ts` (scoped follow-up read)
- Direct reads of `lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`,
  `labour-compliance.ts`, `safety-system.ts` and `labor-system.ts` slices.

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all gates and 5 findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime: not re-probed.

## Enhancement pass

Re-verified against current source (runtime **not re-probed**, no dispatcher probe authorized):

- WSP-01 confirmed: `labour-compliance.ts:360-362`; Night caller `labor-system.ts:522`; no
  opening-state initializer for `labourCompliance` (grep). Fix flagged Needs improvement because
  an unconditional sweep changes every scenario's cash after day 60 and breaks the module's
  byte-identical contract (`labour-compliance.ts:1-7`).
- WSP-02 confirmed: `labour-compliance.ts:172-189`; scope extended to `sprayPPEStocked`
  (`:198-205`), `flowerCutPPEStocked` (`:207-213`) and the bin-entry harness gate
  (`bin-entry.ts:78-82`).
- WSP-03 confirmed: `labour-compliance.ts:496-512`.
- WSP-04 confirmed: `safety-system.ts:42-67` vs `labor-system.ts:231`, `:781-809`.
- WSP-05 corrected: the Night sweep charges once (`labour-compliance.ts:408-416`), but filing
  later collects the grown remainder (`:286-304`), so "no further liability" is incomplete.
- NEW-01: `isSafetyCertified` accepts any safety cert (`safety.ts:39-41`) and `rollInjury`
  applies the 0.5 discount regardless of task (`labor-system.ts:228`).

Could not be re-verified without a run: the economics of protected vs unprotected crews and the
dispatcher acceptance of every alias.

Queries used: `labourCompliance`; `advanceLabourComplianceNight`;
`certifiedRateMultiplier|isSafetyCertified|SAFETY_CERT`;
`WORKERS_COMP_PREMIUM_RATE|compPremium|workersComp`; `workersCompPremiumCents|workersCompClaimCents`.
Direct reads of `engine/labour-compliance.ts`, `engine/safety-system.ts`, `engine/safety.ts`,
`engine/labor-system.ts:205-295,500-525,780-820,960-1120`, `engine/labour-management.ts:770-840`,
`engine/bin-entry.ts`, `tools/registry/labor-payroll.ts:1-220`, and
`prompts/scenario-prompts/46-worker-safety-ppe-farmer.md`.

Evidence-class summary: source-verified for every disposition; no new committed-artifact,
runtime-probed or historical claims.
