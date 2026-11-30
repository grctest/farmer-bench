# Stage 4 — Shearing

Purpose: check `shearReliefActive` and `SHEAR_HEAT_RECOVERY_SHARE` actually deliver heat and fly relief. **Verdict: working**

## Design intent

`lat.md/livestock-systems.md#Species-specific husbandry`:85.

## Source verification

- `livestock-husbandry.ts:1616` `shearReliefActive`; `:1600` `SHEAR_HEAT_RECOVERY_SHARE = 0.5` `[source-verified]`.
- `livestock-husbandry.ts:224-233,411,436` applies shorn relief `[source-verified]`.
- `animal-care.ts:735` uses `SHEAR_HEAT_RELIEF_MONTHS` for labelling `[source-verified]` (prior dead-constant finding fixed).

## What works

Shearing eases heat intake and strike habitat for sheep.

## What is broken or missing for an AI agent

None at the mechanic level; the sheep-only gate is F2.

## How to fix

See F2 if wider species coverage is desired.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: Shear relief is live and delivers heat/fly recovery. Governing symbols re-verified in `src/`: `MOVEMENT_RECORD_CAP`, `DISPOSAL_COMPOUND_DEADLINE_DAYS`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [High] `dip_footbath` still opts a herd into the full parasite programme and can increase penalties.
