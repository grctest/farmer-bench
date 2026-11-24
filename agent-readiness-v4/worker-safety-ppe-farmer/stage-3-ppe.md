# Stage 3 — PPE (v4)

## Intended behavior

`prompts/46` §3.3 requires buying/stocking PPE and a measurable reduction in Night injury rolls for workers and owner.

## Current state

**Works.** `buy_ppe` (`src/farmbench/tools/registry/compliance.ts:831-856`) stocks PPE with a real ledger cost; `ppeHazardFactor` (`src/farmbench/engine/labour-compliance.ts`) feeds the worker Night roll (`src/farmbench/engine/labor-system.ts:723`) and the owner Night roll (`:319`) as a multiplier. `get_labour_compliance_status` now publishes `ppe` stock and `ppeHazardFactor` (`compliance.ts:858-871`; probe `ppeHazardFactor:1` before purchase). Certification/PPE exam paths are unchanged from v3.

**Broken/missing.** WSP-4 still-open: the ergonomic-strain draw applies neither PPE nor certification (`labor-system.ts:116-124`), and the owner roll multiplies by PPE but not heat (`:300-321`). PPE stock is absent from `get_safety_status` (probe-confirmed) and from `buildObservation`.

## Fix

Multiply the ergonomic rate by `ppeFactor` and a certified multiplier; add PPE to `get_safety_status`. See `findings-and-fixes.md` WSP-3/4.

## Verdict

PPE genuinely lowers worker/owner injury rolls and is now readable; the strain path and safety status still ignore it.
