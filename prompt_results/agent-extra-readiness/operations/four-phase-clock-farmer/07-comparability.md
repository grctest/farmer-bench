# 7. Comparability — two seed-1 years trace identically

**Verdict: PARTIAL**

## Evidence

- `src/farmbench/engine/tick.ts:87-89` — set assertion only when `expected` supplied.
- `src/farmbench/engine/systems.ts#standardSystemNames` publishes the expected set; `lat.md/architecture.md#Rulesets and comparability` relies on it.
- No runtime seed-1 year was executed here (FC-04).

## What works

- Seed-addressed RNG (`core/rng.ts#uniform`) and canonical hashing make identical inputs produce identical outputs.

## What is broken or missing for an AI agent

- A caller can bypass set comparison; runtime comparability is source-verified only.

## Fix

- Apply FC-01 and FC-04.

