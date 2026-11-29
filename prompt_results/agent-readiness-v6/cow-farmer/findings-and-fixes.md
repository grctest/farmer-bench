# Findings and fixes — cow farmer (current source)

Severity: Critical / High / Medium / Low as defined in the prompt. Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audit only). Each open finding was re-derived from current source.

## COW-01 — High — cattle-only economics unproven (STILL OPEN)

**Finding (source-verified + committed-artifact).** No fixed-seed dairy-only or beef-only margin is published. `README.md:3` and `docs/reference/scripted-year-baseline.json` cover a mixed crop-and-layer script unprofitable on seeds 1–3. No dispatcher probe was run, so runtime settlement success is not claimed.

**Fix.** Add seed-1 dairy-only and beef-only driver assertions with positive NAV deltas, or publish catalog-derived margin bands in `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`.

**Regression scenarios.** Positive: dairy-only season ends with a balanced ledger and positive NAV. Negative: no-cooler run shows tank dump share and no premium cash.

## COW-04 — Medium — synthetic NMP threshold enforcement remains disabled (STILL OPEN, reframed)

**Finding (source-verified).** `engine/manure-management.ts#SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT = 'disabled'` (`:81`). A plan can be filed without enforcing nutrient limits. The status payload does disclose this (`manureManagementStatus:213`, `syntheticNmpThresholdEnforcementStatus():355`), which closes the stale disclosure gap, but the underlying compliance mechanic remains advisory: an agent could over-trust a filed plan.

**Fix.** Either enable enforcement against catalog nutrient limits, or keep `syntheticNThresholdEnforcement: 'disabled'` in `get_mmp_status` and add a matching critical compliance alert so the advisory nature is unmissable.

**Regression scenarios.** Positive: status explicitly reports `disabled` and an over-application is not described as compliant. Negative: an enabled enforcement build rejects an over-limit plan with a specific code.

## Verified working (no finding; source-verified)

- Wood curve, daily milk, SCC/components and tank tick have live callers (`dairy-operations.ts:62,343,727`; `calibrated-livestock.ts:156`; `livestock-tick.ts`).
- Dry-off rule at 305 days is live (`dairy-operations.ts#shouldDryOff:539`, `calibrated-livestock.ts#dairyDryOffDue:244`).
- Gestation/sync/embryo have a Night caller (`advanced-reproduction.ts`, `labor-system.ts`).
- Ration/forage/resource/mortality helpers consume persisted state (`livestock-ration.ts:194`, `livestock-growth.ts:153`, `livestock-reserves.ts`).
- Four manure paths with engine-derived nutrients and invariant checks (`manure-application.ts`, `state/manure-invariants.ts`).
- One sale gate and one head/value write-down (`livestock-sale-gate.ts`, `livestock-value.ts`).
- Unified `manureReadiness` observation (COW-03 fix, see above).

## Now-fixed / resolved since prior audit

**COW-03 resolved** — `observe.ts#manureReadinessObservation:2612` merges MMP, storage and application records with enabling tools and publishes at `:2875`. **COW-02 resolved** (prior wave) — dairy status discovery named as canonical live reads. COW-04's disclosure half is fixed (reframed finding retains the advisory-enforcement half).

## Evidence limits

All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.
