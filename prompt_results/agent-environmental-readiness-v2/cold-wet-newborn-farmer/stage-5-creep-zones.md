# Stage 5 — Creep zones: are young-stock feed access and shelter enforced?

Purpose: verify `assessCreepZone` protects piglets. **Verdict: real only for the natural farrowing tick.**

## Design intent

`lat.md/livestock-systems.md#Welfare and husbandry`:37 and `#Species-specific husbandry`:85.

## Source verification

- `livestock-husbandry.ts:465-473` gates creep assessment on `calvedSwine` alone; `assessCreepZone` at `livestock-ration.ts:620` applies a chilled-piglet loss `[source-verified]`.
- `calvedSwine = calved && species === 'swine'` in `livestock-tick.ts:731` (H2) `[source-verified]`.
- The added `daysSinceBirth <= 21` condition at `livestock-husbandry.ts:449` is scoped to the brooder gate, not creep `[source-verified]`.

## What works

A naturally farrowed swine herd with an unwarmed creep zone loses piglets; warming it prevents the loss.

## What is broken or missing for an AI agent

- **H2:** purchased-bred or already-farrowed herds with newborn piglets get no creep assessment, so the agent can believe protection is unnecessary `[source-verified]`.

## How to fix

Mirror the brooder gate for creep zones. See `findings-and-fixes.md` H2.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
