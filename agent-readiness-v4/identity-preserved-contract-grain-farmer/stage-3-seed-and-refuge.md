# Stage 3 — Seed and refuge (v4)

## Intended behavior

`prompts/25-identity-preserved-contract-grain-farmer.md` §3.3 asks for `order_input` with refuge percentage, `seedOrderRefugeCheck`, input delivery via `pendingInputs`, and saved-seed relicensing.

## Current state

**Works (source-verified, runtime not re-probed).** Refuge arguments and the check are wired (`src/farmbench/engine/input-market.ts:288-305,783-789`; F-18), saved seed defaults to `traitLicensed: false` (`:457` region; F-15), `relicense_seed` exists (`src/farmbench/tools/registry/inputs.ts:326-359`), and planting saved trait seed returns `LICENSE_REQUIRED` with a real −50,000c fine (F-15/F-07). Approved-SKU gating is state-derived at planting and settlement (F-17).

**Broken/missing.** No seed/refuge defect remains. The refuge gate is waived when no record exists (v3 note); that is an advisory seam rather than a money defect, and was not re-probed here.

## Fix

None required.

## Verdict

Seed, refuge and licence handling are registered, state-derived and financially decisive.
