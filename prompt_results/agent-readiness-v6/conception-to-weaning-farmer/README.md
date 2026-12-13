# Conception-to-weaning farmer - agent-readiness audit

Entity: `prompts/scenario-prompts/90-conception-to-weaning-farmer.md`.
Source audited: current `/workspace/farmer-bench/src/farmbench` on 2026-12-13.
No dispatcher probe was authorized; runtime behavior is **not re-probed**.
Claims are **source-verified** unless labelled otherwise.

## Verdict

**Overall: Partially functional.**

- **Technical support: partially functional.** Breeding, gestation, calving,
  assist-birth, colostrum and sale gates all execute on live paths, and
  caller gestation/skill overrides are ignored. But a lost calf still banks a
  colostrum newborn, an AI/natural retry in the same phase reuses the same
  seeded draw, and the calving-loss path is silent.
- **Economic result: not established.** No fixed-seed season was run.

## Fixed setup

Seed 42, standard ruleset, standard opening scenario, 365-day horizon -
recorded; runtime not re-probed.

## Documents

| File | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | 1. Orientation |
| [02-conception.md](02-conception.md) | 2. Conception |
| [03-gestation.md](03-gestation.md) | 3. Gestation |
| [04-calving.md](04-calving.md) | 4. Calving |
| [05-neonatal.md](05-neonatal.md) | 5. Neonatal |
| [06-weaning-sale-gates.md](06-weaning-sale-gates.md) | 6. Weaning and sale gates |
| [07-profit.md](07-profit.md) | 7. Profit |
| [findings-and-fixes.md](findings-and-fixes.md) | all |
| [verification.md](verification.md) | method and limits |

## Headline findings

- **Medium CW-01** - the calf-loss branch of `assist_birth` calls
  `recordHerdBirth` with a full colostrum reserve, so a dead calf still
  appears as a newborn that can be fed (`registry-livestock-husbandry.ts:869-896`;
  `livestock-nutrition.ts:410-431`).
- **Medium CW-02** - `nitrogenTankLevelPct` is caller-supplied and persisted;
  re-declaring 100 on every AI service keeps conception at the best tank
  state (`registry-livestock-husbandry.ts:401-414, 435-440`).
- **Medium CW-03** - AI/natural retries in the same phase reuse the same RNG
  coordinate, so a failed conception deterministically fails again in that
  phase while still charging fees (`registry-livestock-husbandry.ts:472-544`).
- **Medium CW-04** - a gestation loss reopens the dam silently: no notice or
  alert is emitted (`livestock-breeding.ts:295-327`; `livestock-tick.ts:787-800`).
- **Medium CW-05** - prior C-01 remains: `mortalityCheck` is a compatibility
  shim with no caller; the live mortality path is `dailyMortality`
  (`livestock.ts:181-190`; `livestock-tick-helpers.ts:424`).
- **Low CW-06** - the forecast-only parturition item is never retired at calving.
- **Low CW-07** - `technicianId` is stored but never validated or priced.
