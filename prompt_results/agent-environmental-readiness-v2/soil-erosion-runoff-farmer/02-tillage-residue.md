# Stage 2 — Tillage and residue choices

Tillage policy and residue cover set the season's erosion baseline.

## What works

- `TILLAGE_POLICIES` publishes fuel, erosion, residue-retention and compaction multipliers for conventional/reduced/strip/no-till/ridge (`src/farmbench/engine/tillage-policy.ts:23-60`). No-till has erosion ×0.25, residue retention 0.9.
- `set_tillage_system` is a registered tool (`src/farmbench/tools/registry/field-work.ts:1667-1669`), and `tillagePolicyFor` reads the persisted `field.tillageSystem` (`src/farmbench/engine/tillage-policy.ts:68-72`).
- Erosion settlement multiplies the annual rate by `tillagePolicyFor(field).erosionMultiplier` (`src/farmbench/engine/agronomy.ts:1452-1459`), and per-tick residue/compaction settlement comes from `tillagePolicySettlement` (`src/farmbench/engine/tillage-policy.ts:144-167`).
- Conflicting operations are refused through `TILLAGE_FORBIDDEN_OPERATIONS` / `tillageSystemForbids` (`:75-103`).

## What is broken or missing for an AI agent

- The residue lever only takes effect through the policy if the agent also chooses passes consistent with it; there is no single read that says "current cover → expected erosion under this policy". `get_erosion_status` shows cover and slope but not the policy multiplier or the projected erosion under an alternative system, so the agent must compute the comparison itself.
- `coverFractionForField` ignores `tillageSystem` directly (F-5), so switching to no-till changes the erosion multiplier but not the cover term, under-crediting the switch.

## What is live

The tillage choice is a real, persisted, priced lever that changes erosion settlement and refuses contradictory operations.
