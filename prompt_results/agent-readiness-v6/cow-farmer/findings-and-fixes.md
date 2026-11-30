# Findings and fixes — cow farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### COW-01 — High — cattle-only economics unproven

**Finding (source-verified).** No fixed-seed dairy-only or beef-only margin is published. `README.md:3` and `docs/reference/scripted-year-baseline.json` cover a mixed crop-and-layer script unprofitable on seeds 1–3. No dispatcher probe was run, so runtime settlement success is not claimed.

**Fix.** Add seed-1 dairy-only and beef-only driver assertions with positive NAV deltas, or publish catalog-derived margin bands in `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`.

**Positive regression scenario (proposed).** dairy-only season ends with a balanced ledger and positive NAV.

**Negative regression scenario (proposed).** no-cooler run shows tank dump share and no premium cash.

## Resolved since the prior audit

- **COW-03 resolved** — `engine/observe.ts#manureReadinessObservation` merges MMP, storage and application records with enabling tools.

- **COW-02 resolved** — dairy status discovery named as canonical live reads (`dairy-operations.ts#headWeightedTankTempC`).

- **COW-04 disclosure half resolved** — `manure-management.ts#syntheticNmpThresholdEnforcementStatus` publishes the advisory enforcement state; the disabled-enforcement mechanic remains open.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`. Changed files: `src/farmbench/engine/manure-management.ts`, `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/registry/manure.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
