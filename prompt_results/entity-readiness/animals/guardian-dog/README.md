# Guardian dog (`guardian_dog`) — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/animals-08-guardian-dog.md` re-derived from the current
`src/` and `lat.md/` tree on 2026-12-28.

## Overall verdict

**Fully functional (source-verified and runtime-probed after fixes, 2026-12-30).**

All defects found by the original audit are now implemented and verified:
the walk-stamp fallback (GD-04), the sheltered-yard thermal seam (GD-05), the
multi-dog deterrence scaling (GD-06), the `workingAnimal` sale-gate authority
(GD-07), the tool-description drift (GD-08/GD-11), the stale `lat.md` claim
(GD-09), the assignment health floor (GD-10), and the brief anchor corrections
(GD-01/GD-02). The original pre-fix verdict below is preserved as historical
audit context.

_Original audit verdict (2026-12-28, pre-fix):_ **Partially functional (source-verified; no runtime probe).**

The guardian-dog loop was implemented end to end in current source — catalog identity
and 40,000¢/head acquisition, 0–4 cap, persisted yard siting, 0.5 kg/day feed and
4 L/day water from catalog rates, no ration/growth/breeding tables (all handled
fail-safe), the paid `walk_guardian_dogs` chore, the cross-herd `assign_guardian`
predation seam, the working-animal sale block, 0.5 kg/day manure, and death/illness
suppression. Source-verified defects remained (hidden register-the-dog prerequisite,
sheltered yard not wired to thermal relief, 4-dog head count saturates deterrence,
plus reference/doc drift). No fixed-seed dispatcher probe or `bun test` run was
performed at audit time, so runtime success was not claimed then; post-fix probe
evidence is recorded in [verification.md](verification.md).

- **Technical support:** Fully functional — core loop exists, is source-verified,
  and the post-fix probe shows 0 dogs → baseline risk, 1 dog → 0.55 reduction,
  4 dogs → 0.959 reduction.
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

## Implementation outcome (2026-12-30)

Every open finding in [findings-and-fixes.md](findings-and-fixes.md) is now
implemented and verified; see that file's "Implementation status" table and
[verification.md](verification.md) for exact commands, probe output and test
evidence.

- GD-04 (walk stamp without a dog predation seam): fixed with a
  `speciesDetail` fallback in `guardianWalkReduction`, plus a purchase-time
  water-care stamp in `buyLivestock`.
- GD-05 (sheltered yard thermal relief): fixed via `effectiveShelterKind` in the
  thermal tick.
- GD-06 (four dogs saturating at one head): fixed with multiplicative per-head
  deterrence (`1 - (1 - 0.55)^head`).
- GD-07/GD-10/GD-08/GD-11/GD-09/GD-01/GD-02: flag authority, health-floor
  parity, description/doc/anchor drift all fixed.

Runtime evidence: `probes/guardian-dog-seam-probe.ts` (seed
`animals-guardian-dog`, opening state) reports baseline risk `0.0004018`;
1 dog `0.0001808` (reduction `0.55`); 4 dogs `0.0000165` (reduction `0.959`).
