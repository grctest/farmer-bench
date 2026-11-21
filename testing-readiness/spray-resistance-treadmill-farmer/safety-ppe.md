# Path 6 — Safety, PPE, and certifications

**Verdict: Partial (the hazard math moves); Unguarded (the realised injury from spraying does not change).**

## Design intent

`lat.md/environmental-systems.md#Worker safety` says PPE stock lowers worker/owner injury rolls, certifications halve the hazard rate, and heat raises the Night hazard. `lat.md/compliance-trade.md#Employment compliance and PPE` says `buyPPE`/`ppeHazardFactor` "measurably changes Night injury outcomes". `lat.md/community-welfare.md#Owner work capacity` says tools record hazardous actions through `resolveOwnerExposure` and the dispatcher blocks owner-only tools by capability.

## What the code actually does

- `src/farmbench/engine/safety.ts:5` `certifiedRateMultiplier` (certified → 0.5), `:19` `safetyHazardRate`, `:65` `evaluateWorkSafety`. `src/farmbench/engine/safety-system.ts:36` `heatInjuryFactor`, `:23` `ergonomicInjuryRate`.
- `src/farmbench/engine/labour-compliance.ts:112` `ppeHazardFactor` (min hazardFactor over owned stock), `:267` `buyPPE`, `PPE_PROFILES` at `:95-109` (respirator 0.5, gloves 0.8, …).
- PPE factor is applied to the worker Night roll (`src/farmbench/engine/labor-system.ts:690`) and the owner Night roll (`:312`), and to heat/ergonomic hazards.
- **Defect:** `src/farmbench/engine/owner-exposure.ts:149` `resolveOwnerExposure` has only two callers tree-wide — `src/farmbench/tools/registry/operations.ts:517` (bin entry) and `src/farmbench/tools/registry/labor.ts:837` (chores via `assign_task`). `src/farmbench/tools/registry/field-work.ts:102` `spray_field` is a work-order creator and never records an exposure event. `OWNER_CAPABILITY_TOOLS` (`:137-143`) already maps `spray_field → chemical_handling`, but nothing writes it.
- `applySprayLabelChecks` (`work-order-label-checks.ts:123-126`) treats `W-owner` as certified, so "never buying certifications" does not raise the owner's spray hazard on the standard path.

## Measured outcomes (seed 1)

- `probe-outcome.ts` treadmill, no PPE: `ppeHazardFactor = 1` throughout; one owner injury on **day 266**, `kind: 'strain'`, `cause: 'owner-night-0-266'`, `blockedCapabilities: ['heavy_machinery']`.
- Treadmill with `buy_ppe` respirator×2 + gloves×2: `ppeHazardFactor = 0.5`, but the **same** day-266 strain injury with identical cause/severity/recovery occurred. PPE changed the multiplier, not the realised spray-season injury.
- `buy_ppe` is reachable and priced (`probe-outcome.ts` returned OK), and `get_labour_compliance_status` lists the requirements (also recorded in `agent-readiness-v2/large-crew-multi-foreman-farmer/stage-6-payroll-compliance.md`).

## Cross-relevance

`agent-readiness-v2/solo-diy-farmer/findings-and-fixes.md` **S2 (High)** already records exactly this: "`resolveOwnerExposure` has only two callers ... `spray_field` ... never append ... PPE (`ppeHazardFactor`) cannot affect field-work injury risk", with the same proposed fix. This audit independently reproduces it on the treadmill and confirms it persists in the current tree. `agent-readiness-v2/large-crew-multi-foreman-farmer/stage-6-payroll-compliance.md` verifies PPE purchase/certification reachability (held).

## Fix direction (prose only)

Call `resolveOwnerExposure` at spray work-order completion with `kind: 'chemical'` and `guarded` derived from `ppeHazardFactor`/certifications/safety status, and make `OWNER_CAPABILITY_TOOLS` the single source of truth for both recording and dispatcher blocking. Add a seed-1 regression asserting an unguarded spray raises the owner-exposure multiplier and that buying a respirator lowers the realised injury hazard. Do not weaken `ppeHazardFactor` or the certification discount.
