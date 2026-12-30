# Guardian dog (`guardian_dog`) — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/animals-08-guardian-dog.md` re-derived from the current
`src/` and `lat.md/` tree on 2026-12-28.

## Overall verdict

**Partially functional (source-verified; no runtime probe).**

The guardian-dog loop is implemented end to end in current source — catalog identity
and 40,000¢/head acquisition, 0–4 cap, persisted yard siting, 0.5 kg/day feed and
4 L/day water from catalog rates, no ration/growth/breeding tables (all handled
fail-safe), the paid `walk_guardian_dogs` chore, the cross-herd `assign_guardian`
predation seam, the working-animal sale block, 0.5 kg/day manure, and death/illness
suppression. Source-verified defects remain (hidden register-the-dog prerequisite,
sheltered yard not wired to thermal relief, 4-dog head count saturates deterrence,
plus reference/doc drift). No fixed-seed dispatcher probe or `bun test` run was
performed (no operator authorization), so runtime success is not claimed.

- **Technical support:** Partially functional — core loop exists and is source-verified;
  the defects in `findings-and-fixes.md` break parts of the effective/observable gates.
- **Economic result:** source-derived only. 40,000¢/head plus ~41.6k¢/yr of 7-day
  walks exceeds avoided predation loss for a small protected flock at typical
  predator pressure; viability depends on herd value and stock pressure. Not runtime-probed.

## Evidence classes used

- `source-verified` — read from current `src/` and `lat.md/` on 2026-12-28.
- `committed-artifact` — `tests/unit/entity-readiness/animals-guardian-dog.test.ts`
  (read, not executed).
- `runtime-probed` — none. No dispatcher probe was authorized or run.
- `historical` — the prompt's "Current implementation notes" (GD-01/GD-02).

Planned (not executed) probe setup if later authorized: seed `animals-guardian-dog`,
ruleset default, opening scenario `buildStartingState(catalog)`, horizon 365 days,
zero-dog vs one-to-four-dog protected flock comparison.

## Report contents

- [verification.md](verification.md) — anchor resolution, evidence classes, method.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes and regression scenarios.
- [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md)
- [stage-02-housing-siting.md](stage-02-housing-siting.md)
- [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md)
- [stage-04-weather-thermal.md](stage-04-weather-thermal.md)
- [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md)
- [stage-06-lifecycle-none.md](stage-06-lifecycle-none.md)
- [stage-07-daily-chores.md](stage-07-daily-chores.md)
- [stage-08-products-none.md](stage-08-products-none.md)
- [stage-09-sell-cull.md](stage-09-sell-cull.md)
- [stage-10-manure.md](stage-10-manure.md)
- [stage-11-death-disposal.md](stage-11-death-disposal.md)
- [stage-12-predation-proof.md](stage-12-predation-proof.md)

## Headline corrections to the brief

1. `HERD_HOUSING_CAPS` **does** carry `guardian_dog: WORKING_DOG_CAP` (4); the "no
   housing cap entry" premise is refuted (source-verified).
2. The guardian dog is registered through `manage_predation action=assign_guardian`
   (`assignGuardian`), not through `installPredatorControl`; `predationRisk` ignores
   legacy `guardian_dog` controls. `installPredatorControl(...,'guardian_dog',...)`
   returns `UNKNOWN_PRODUCT` (source-verified).
3. `walk_guardian_dogs` is a `SPECIES_CHORES` id in `species-husbandry.ts`, not a
   `CARE_TASK_SPECS` id in `care.ts` (source-verified).
