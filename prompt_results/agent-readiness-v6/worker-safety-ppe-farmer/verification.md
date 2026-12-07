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
