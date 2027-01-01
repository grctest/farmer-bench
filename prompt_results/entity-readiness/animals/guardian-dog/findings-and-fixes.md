# Findings and fixes — guardian dog

Source-only audit (2026-12-28). Evidence class is `source-verified` unless noted.
No runtime probe was run.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money
mint) · **High** (advertised capability dead, materially misleading, economically
exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state,
material agent friction) · **Low** (localized schema/doc/helper drift).

IDs GD-01..GD-16 follow the prior audit's numbering where the topic is the same.

## Critical

None found in current source. No path was found that mints cash/receivable, goods
or NAV from a guardian dog, and no path was found that corrupts state or crashes the
harness for a guardian-dog input. (`livestockSaleGate` blocks all sale outlets;
`workingAnimalNotSaleable` is table-driven; `SPECIES_RATIONS` / `GROWTH_CURVES` /
`BREEDING_WINDOWS` lookups all fall back safely.)

## High

None confirmed source-only. The 4-dog saturation (GD-06) is rated Medium because
deterrence is not dead — one dog still works — but it is materially misleading to
buy four.

## Medium

### GD-04 — Walk stamp is invisible unless the dog herd is itself registered for predation

**Evidence:** source-verified.

- `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` writes
  `predation.guardianWalkYearIndex/Day` only when `herd.predation !== undefined`;
  otherwise it writes only `speciesDetail.lastGuardianWalk*`.
- `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` reads only
  `herd.predation.guardianWalkYearIndex/Day`, so a walked, unregistered dog
  contributes `0`.
- `src/farmbench/engine/predation.ts#assignGuardian` returns `GUARDIAN_WALK_STALE`
  unless `guardianWalkReduction(dog, clock) > 0`.
- The `yard_siting` alert (`species-husbandry.ts#speciesChoreAlerts`) and the
  `manage_predation` tool description tell the agent to walk the dog then
  `assign_guardian`; neither tells the agent to `manage_predation action=register`
  on the **dog** herd (only the protected herd must be registered for the seam).
  An agent that registers only the protected herd pays for `perform_species_chore
  choreId=walk_guardian_dogs` and then gets `GUARDIAN_WALK_STALE`.

**Fix:** in `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction`, fall
back to `herd.speciesDetail?.lastGuardianWalkYearIndex/Day` when
`herd.predation.guardianWalkYearIndex` is undefined (keep `predation` as the
preferred author), **or** eagerly create the dog's `predation` seam at purchase in
`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, **or**
name the register step in `speciesChoreAlerts` (`yard_siting` message) and the
`manage_predation` description.

**Regression scenarios:** positive — register the protected herd only, buy + walk a
dog, `manage_predation action=assign_guardian` succeeds and
`predationRisk(..., state)` drops; negative — an unwalked dog, a stale-walk dog and
a `head: 0` dog still fail assignment with `GUARDIAN_WALK_STALE` / `GUARDIAN_NOT_LIVE`.

### GD-05 — `yardSiting.sheltered` / `repair_yard` does not reach the thermal tick

**Evidence:** source-verified.

- `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` and
  `src/farmbench/engine/livestock-welfare.ts#herdWelfare` do read `yardSiting`.
- The thermal tick (`src/farmbench/engine/livestock-tick.ts` lines ~244/254/261)
  reads `herd.shelterKind` via `shelterThermalRelief` / `mitigateThermalLoad` /
  `heatFactorForHerd`; `yardSiting.sheltered` is never consulted.
- `buyLivestock` sets `yardSiting` but not `shelterKind`, and `repair_yard` sets
  `yardSiting.sheltered: true` but not `shelterKind`. So a "sheltered" guardian
  yard yields no heat/cold relief unless the agent separately calls
  `manage_livestock action=shelter`. The yard alert wording implies `repair_yard`
  fixes shade/shelter.

**Fix:** in `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (or a shared
`effectiveShelterKind(herd)` helper) treat `herd.shelterKind ?? (herd.yardSiting?.sheltered ? 'shelter' : undefined)`;
or have `repair_yard`/`buyLivestock` write `shelterKind: 'shelter'` alongside the
siting flags.

**Regression scenarios:** positive — a dog with `yardSiting.sheltered: true` gets a
thermal relief note/heat-intake recovery identical to `shelterKind: 'shelter'`;
negative — `yardSiting.sheltered: false` leaves the full heat penalty in place and
an unsecured yard still zeroes deterrence.

### GD-06 — Four dogs give the same deterrence as one, but cost 4× to buy and keep

**Evidence:** source-verified.

- `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` computes
  `headFactor = max(0, min(1, herd.head))`, saturating at one head. Any herd of
  1–4 dogs gets the same 0.55 ceiling.
- `buyLivestock` merges same-species purchases into the existing herd
  (`existingIndex = state.livestock.findIndex(h => h.speciesId === speciesId)`),
  so an agent cannot create multiple dog herds to use `MAX_GUARDIAN_HERDS = 4`
  multiplicatively. Total dog deterrence is capped at 0.55.
- Catalog advertises `units: "0-4 working dogs"` and 40,000¢/head; four dogs cost
  160,000¢ + 4× feed/water/manure for zero extra risk reduction.

**Fix:** either scale `headFactor` by head count (e.g. bounded
`min(1, 0.55 * head)` — still one ceiling but linear up to 4), or cap the buy path
at 1 working dog and update the catalog `units`/prompt, or allow distinct dog herds
so `MAX_GUARDIAN_HERDS` is reachable. Whichever is chosen, make the catalog,
`lat.md/livestock-systems.md` and `predationRisk` agree.

**Regression scenarios:** positive — a 4-head dog herd yields strictly greater
`assignedGuardianReduction` than a 1-head herd, or the buy path refuses a second
head with a specific code; negative — `guardianWalkReduction` stays bounded at
0.55 and a `head: 0` herd still returns 0.

## Low

### GD-01 — Brief-level reference drift: `installPredatorControl` / legacy `guardian_dog` control (open brief correction)

**Evidence:** source-verified (also `historical` from the prompt's post-remediation note).

Current source registers protection through `assignGuardian` and
`manage_predation action=assign_guardian`; `predationRisk` explicitly filters out
legacy `guardian_dog` controls and `PREDATOR_CONTROLS` has no `guardian_dog` entry.
`installPredatorControl(..., 'guardian_dog', ...)` returns `UNKNOWN_PRODUCT` with no
cash/state mutation. The prompt's "(post-remediation)" note is accurate; keep it.

**Fix:** update the prompt/brief anchor list to `assignGuardian` /
`assignedGuardianReduction`; no engine change.

**Regression scenarios:** positive — `installPredatorControl` with `'guardian_dog'`
rejects with `UNKNOWN_PRODUCT` and unchanged ledger; negative — `assign_guardian`
still requires a walked, live dog.

### GD-02 — Brief-level reference drift: `walk_guardian_dogs` is a `SPECIES_CHORES` id (open brief correction)

**Evidence:** source-verified.

`walk_guardian_dogs` (plus `repair_yard`, `water_yard`) lives in
`src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`, not in
`src/farmbench/engine/care.ts#CARE_TASK_SPECS`.

**Fix:** update the prompt/brief anchor table; no engine change.

**Regression scenarios:** positive — `SPECIES_CHORES` exposes the three working-dog
chores and `CARE_TASK_SPECS` does not; negative — an unknown chore id still returns
`UNKNOWN_TASK`.

### GD-07 — `workingAnimal` is a persisted flag with no downstream consumer

**Evidence:** source-verified.

`buyLivestock` writes `workingAnimal: true` for `guardian_dog`, and
`assertLivestock` validates its type, but no engine read consults it: the sale gate
uses the species cull tables (`workingAnimalNotSaleable`), and predation uses
`speciesId` (`guardian_dog` / `dog`).

**Fix:** either delete the field, or make `workingAnimal` the authority (e.g.
`workingAnimalNotSaleable`/`assignGuardian` check `herd.workingAnimal === true`),
and document the invariant link.

**Regression scenarios:** positive — a hand-edited `workingAnimal: true` on a sheep
herd still cannot be sold as a working animal if species is the authority, or the
inverse if the flag becomes authority; negative — a guardian dog with
`workingAnimal: true` still returns `WORKING_ANIMAL_NOT_SALEABLE`.

### GD-08 — `buy_livestock` description omits `guardian_dog`

**Evidence:** source-verified.

`src/farmbench/tools/livestock/livestock.ts` describes species as
`layer/broiler/beef_cow_calf/feedlot … dairy_cow`; the input schema and handler do
accept `guardian_dog`. Low agent-facing drift.

**Fix:** add `guardian_dog` (working dog) to the description.

**Regression scenarios:** positive — description names `guardian_dog`; negative —
schema still rejects unknown species.

### GD-09 — Stale doc line: "guardian walk … refreshes an installed control to 100% condition"

**Evidence:** source-verified against `lat.md/livestock-systems.md:157`.

`performSpeciesChore('walk_guardian_dogs')` sets the walk stamp and never touches
`predation.controls`. Fix the sentence to describe the walk stamp and
`guardianWalkReduction`.

### GD-10 — Assignment health threshold (70%) diverges from the efficacy floor (40%)

**Evidence:** source-verified.

`assignGuardian` rejects `healthPct < 70` (`GUARDIAN_UNHEALTHY`), while
`guardianWalkReduction` is already non-zero from above 40% and full at 70%. An
existing assignment at 55% health still gives partial deterrence but a detached dog
cannot be re-assigned until 70%. Either document the hysteresis or use the same
threshold.

### GD-11 — `perform_species_chore` description omits `repair_yard` / `water_yard`

**Evidence:** source-verified.

The tool description lists only `walk_guardian_dogs`, but `SPECIES_CHORES` also
exposes `repair_yard` and `water_yard`, and `speciesChoreAlerts` tells the agent to
use them. Add them to the description (or the listed chore set) so the agent can
discover yard recovery from the chore tool.

## Resolved premises (not open findings)

- **GD-03 — "No housing cap entry":** refuted. `HERD_HOUSING_CAPS.guardian_dog`
  and `HERD_CAPACITY_CAPS.guardian_dog` both equal `WORKING_DOG_CAP = 4`; a fifth
  dog is rejected with `WORKING_DOG_LIMIT_EXCEEDED` before any ledger/state write.
- **Species-id aliases** normalise through `normalizeLivestockSpeciesId`, which
  `normalizeCalibratedSpeciesId` builds on; `WELFARE_MINIMUM_STANDARD` is exported
  and applied by `livestock-health.ts`; `procedureAdjustedSaleCents` is consumed by
  the sale tools.
- **GD-10/GD-16 — no saleable product:** `workingAnimalNotSaleable` and
  `livestockSaleGate` return `WORKING_ANIMAL_NOT_SALEABLE` for every sale/cull/auction
  outlet; no dog cull product or cull price exists.

## Implementation status (2026-12-30)

All open findings are implemented and verified. GD-01/GD-02 (brief-level drift)
were corrected in `prompts/plan-prompt/animals-08-guardian-dog.md`; no engine
change was needed for them. GD-03 and the other resolved premises stay closed.

| ID | Severity | Status | Files & symbols | Evidence |
|---|---|---|---|---|
| GD-04 | Medium | Implemented and verified | `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` (falls back to `speciesDetail.lastGuardianWalk*`); `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (seeds the purchase-time water-care stamp so the starter-water yard is live) | `tests/unit/entity-readiness/animals-guardian-dog.test.ts` GD-04 positive/negative; `probes/guardian-dog-seam-probe.ts` |
| GD-05 | Medium | Implemented and verified | `src/farmbench/engine/livestock-ration.ts#effectiveShelterKind`; `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` (uses the effective shelter for wind chill, mitigation and heat factor) | `animals-guardian-dog.test.ts` GD-05 tests; `tests/unit/engine/livestock-husbandry-rewards.test.ts` thermal parity test |
| GD-06 | Medium | Implemented and verified | `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` (multiplicative per-head `1 - (1 - 0.55)^head`) | `animals-guardian-dog.test.ts` GD-06 tests; probe: 1 dog 0.55, 4 dogs 0.959 |
| GD-07 | Low | Implemented and verified | `src/farmbench/engine/livestock-sale-gate.ts#workingAnimalNotSaleable` / `#livestockSaleGate` (flag authoritative); `src/farmbench/engine/predation.ts#assignGuardian` (flag accepted as guardian identity); `lat.md/livestock-systems.md` | `animals-guardian-dog.test.ts` GD-07 tests |
| GD-08 | Low | Implemented and verified | `src/farmbench/tools/livestock/livestock.ts` `buy_livestock` description | `animals-guardian-dog.test.ts` GD-08/GD-11 description tests |
| GD-09 | Low | Implemented and verified | `lat.md/livestock-systems.md` | `lat check md` (no new errors from this edit) |
| GD-10 | Low | Implemented and verified | `src/farmbench/engine/predation.ts#assignGuardian` now uses `GUARDIAN_MIN_HEALTH_PCT` (40) | `animals-guardian-dog.test.ts` GD-10 tests |
| GD-11 | Low | Implemented and verified | `src/farmbench/tools/registry/species-husbandry.ts` `perform_species_chore` description | `animals-guardian-dog.test.ts` GD-08/GD-11 description tests |
| GD-01 | Low | Implemented and verified | `prompts/plan-prompt/animals-08-guardian-dog.md` anchor list + section 3/12 | `animals-guardian-dog.test.ts` GD-04/GD-09 (install rejected as `UNKNOWN_PRODUCT`) |
| GD-02 | Low | Implemented and verified | `prompts/plan-prompt/animals-08-guardian-dog.md` anchor list | `tests/unit/engine/species-husbandry.test.ts` (chore surface) |

### Intentional behavior changes

- A N-head guardian dog herd now combines deterrence multiplicatively
  (`1 - (1 - 0.55 * freshness * health)^N`) instead of saturating at one head;
  four dogs reach `0.959`, one dog stays at the `0.55` ceiling.
- Assignment now uses the `40%` deterrence health floor (`GUARDIAN_MIN_HEALTH_PCT`)
  instead of the stricter `70%` gate, so a partially fit dog that still deters
  can be re-assigned.
- A newly bought confined guardian yard records a purchase-time water-care
  stamp so the three-day starter water is usable immediately; freshness still
  expires on the 2-day window.
- `workingAnimalNotSaleable` accepts the persisted `workingAnimal` flag as an
  alternative authority alongside the species cull tables.

### Test-contract corrections

`tests/unit/entity-readiness/animals-guardian-dog.test.ts` had two stale
assertions: the provider-facing schema canonicalises `control_id`/`herd_id`
(snake_case wins; the camelCase spellings stay in `validationInputSchema`), and
an unsecured yard alert's `enablingTool` correctly names `repair_yard` while the
message names the follow-on `assign_guardian`. Both tests now assert the actual
contract (canonical key + alias admission; repair then assign).

### Unrelated pre-existing failures in the shared tree (not in guardian-dog scope)

- `tests/unit/v6-domain-night.test.ts` — `disposal records a care task...` and
  `a one-year-bearing profile...` fail.
- `tests/unit/engine/livestock-husbandry-rewards.test.ts` — copper-toxicity and
  broiler-brooder tests fail.
- `lat check` reports 252 repo-wide pre-existing errors (none from this report's
  files).
