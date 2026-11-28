# Findings and fixes — cow farmer

Severity: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift).

Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior audit only).

## COW-01 — High — cattle-only economics unproven

**Finding (source-verified + committed-artifact).** No fixed-seed cattle-only margin is published. `README.md:3` and `docs/reference/scripted-year-baseline.json` cover a mixed crop-and-layer script, unprofitable on seeds 1–3. No dispatcher probe was run, so runtime settlement success is not claimed.

**Fix.** Add seed-1 dairy-only and beef-only driver assertions with positive NAV deltas, or publish catalog-derived margin bands in `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`.

**Regression scenarios.** Positive: dairy-only season ends with balanced ledger and positive NAV. Negative: no-cooler run shows tank dump share and no premium cash.

## COW-03 — Medium — manure liability split across three surfaces

**Finding (source-verified).** MMP status (`tools/registry/compliance.ts`), field application (`tools/registry/manure.ts#manureToolEntries`) and storage/compost (`tools/registry/manure-storage.ts#manureStorageToolEntries`) are distinct registries with distinct state (`engine/manure-management.ts`, `manure-application.ts`, `manure-storage.ts`). No observation merges filings, facility fill and application records into one readiness view.

**Fix.** Add a `manureReadiness` block to `src/farmbench/engine/observe.ts#buildObservation` combining `mmpCadenceView`, `daysToFull` and application records, each with an enabling tool.

**Regression scenarios.** Positive: one view lists an overdue filing, a 90%-full pit and a pending application. Negative: a beef farm below `MMP_ANIMAL_UNIT_THRESHOLD = 500` shows no MMP fee deadline.

## COW-04 — Medium — synthetic NMP threshold enforcement remains disabled

**Finding (source-verified).** `engine/manure-management.ts#SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT = 'disabled'` (`:81`). A plan can be filed without enforcing nutrient limits. The current status payload **now discloses** this (`manureManagementStatus` at `:213` and `syntheticNmpThresholdEnforcementStatus()` at `:355`), which closes the stale disclosure gap, but the underlying compliance mechanic remains advisory: an agent reading compliance status could still over-trust a filed plan.

**Fix.** Either enable enforcement against catalog nutrient limits, or keep `syntheticNThresholdEnforcement: 'disabled'` in `get_mmp_status` and add a matching critical compliance alert so the advisory nature is unmissable.

**Regression scenarios.** Positive: status explicitly reports `disabled` and an over-application is not described as compliant. Negative: an enabled enforcement build rejects an over-limit plan with a specific code.

## Verified working (no finding; source-verified)
- Wood curve, daily milk, SCC/components and tank tick have live callers (`engine/dairy-operations.ts`, `engine/livestock-tick.ts:1179`).
- Dry-off rule at 305 days is live (`shouldDryOff`, `livestock-tick.ts:855`).
- Gestation/sync/embryo have a Night caller (`advanced-reproduction.ts`, `labor-system.ts`).
- Ration/resource/mortality helpers consume persisted state (`livestock-ration.ts:194`, `livestock-reserves.ts:194,272`).
- Four manure paths with engine-derived nutrients and invariant checks (`manure-application.ts:456`, `state/manure-invariants.ts`).
- One sale gate and one head/value write-down (`livestock-sale-gate.ts`, `livestock-value.ts`).

## Now-fixed / resolved since prior audit
**COW-02 resolved:** dairy `get_dairy_status`/`cool_tank`/`service_cooler` discovery gap is closed — `get_profit_levers` now explicitly names them as canonical live reads (`src/farmbench/tools/livestock/livestock.ts:69,73,118`) and `manage_dairy`'s schema description lists them (`tools/registry/animal-care.ts:1676`). They remain actions rather than standalone tools, which matches the documented tool surface, so this is no longer reported as a finding. COW-04's disclosure half is also now fixed (see reframed finding). Re-confirmed: wave-1 cattle age defaults/starter reserves and the unified sale gate.

## Evidence limits
All findings source-verified; runtime not re-probed. No `bun test`, full check chain or live model run. Persona profitability not established.
