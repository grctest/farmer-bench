# 06 — Capacity and buffer

## Scope

Are protection capacity limits and any structural frost buffer real, bounded,
and effective?

## What works (`source-verified` + `runtime-probed`)

- **Per-night arm capacity is real and bounded.** `MAX_FROST_ARMS_PER_NIGHT = 4`
  (`water-operations.ts:77`) counts unresolved arms for one target ordinal across
  all fields; the 5th arm is refused with `CAPACITY_EXCEEDED` including
  `capacity`/`pendingArms` (`water-operations.ts:414-430`).
- **Record cap is real.** `MAX_FROST_ARM_RECORDS = 24`
  (`water-operations.ts:79`) refuses additional arms with `RECORD_CAP_EXCEEDED`,
  and the state invariant also caps `frostArms` at 24
  (`invariants-extra.ts:1464`). `retainedFrostArms` prunes records once their
  ordinal is past (`water-operations.ts:360-366`); probe P7 shows the list empty
  two days after a resolved arm.
- **Capacity is readable before a failed arm.** `manage_water_ops status` returns
  `frostArmCapacity { max, used, remaining, targetDay }`
  (`registry/water-operations.ts:343-357`).
- **Structural frost buffer is real and bounded.** `frostBufferC`
  (`protected-cultivation.ts:117`) = `FROST_BUFFER_C[kind]` (greenhouse 4,
  high_tunnel 2.5, nursery 1.5, cold_frame 1; `:86`) × `protectedCoverShare`
  (`:140`, clamped to 1) × `protectedStructureConditionFactor` (`:101`, 0 at
  failed condition to 1). It is consumed by the kill gate (whole-field `:1908`
  and zones `:2171`), by `frostHarvestGateForField` / `harvestFrostOutcome`, and
  by the planting gate (`frostAdjustedForecastMinC`).
- Probe P8: `build_protected_structure { structureKind:'greenhouse', fieldId:
  'F-001' }` succeeds for 6,000,000 cents; `get_protected_structure_status`
  returns `frostBufferC: 0.1`, `protectedYieldFactor: 1.00875`,
  `seasonExtensionDays: 2`. The 40-acre field gets 1 covered acre → 0.1 °C.
- Structures are capped at `MAX_PROTECTED_STRUCTURES = 20`.
- The buffer is effective when a field is small or heavily covered (a 2-acre
  field with one greenhouse is 4 °C × 1.0 = 4 °C).

## What is broken or missing for an AI agent

1. **The buffer is negligible on starter fields (FR-08).** Seed 1's only field is
   40 acres; a 1-acre greenhouse yields 0.1 °C. With the 20-structure cap the
   maximum 40-acre buffer is 2 °C (20 × 1 acre / 40 × 4 °C). That cannot clear
   the 2.2 °C kill ramp for corn unless the whole field is covered. The yield
   factor (0.875% per greenhouse) is the only meaningful benefit.
2. **The buffer does not reach the night-kill timing.** Even a full 4 °C buffer
   is applied in the same phase-blocked kill gate (FR-01) — it helps only if the
   stand survives to the tick that reads the guard.
3. **No readout on field status.** `get_field_status` does not publish
   `frostBufferC`; the agent must call `get_protected_structure_status`. The
   request says "relies on structural buffers only where they exist" — the
   existence is discoverable but not prominent.
4. **Condition derating is nightly.** `syncProtectedStructureConditions` runs at
   night (`greenhouse-climate.ts:475`), so a structure that fails during the day
   keeps its full buffer until the next night.
5. **Capacity is per-night only; future-night capacity is not surfaced.**
   `frostArmCapacity` counts only the current day's pending arms, so an agent
   pre-arming target day 30 gets `used: 0` in the status readout.

## Docs vs code

`lat.md/land-water.md` "Irrigation hazards and frost" documents the bounded
frost pass and the structure buffer. `lat.md/crops.md` "Greenhouse climate and
IPM" says `frostBufferC`/`protectedYieldFactor` scale by `protectedCoverShare`
and condition. The code matches; the numbers make the buffer tiny on large
fields.

## Verdict

**Pass for real, bounded capacity; weak on effectiveness.** The arm cap and
structural buffer are genuine and enforced, but the buffer is marginal on
40-acre starter fields and is read by a kill gate that fires before the guard
matters.
