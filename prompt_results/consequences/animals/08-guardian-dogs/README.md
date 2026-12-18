# Consequence audit - guardian dogs (`guardian_dog`)

Source-first audit of the guardian-dog consequence chain: buy -> yard -> feed/water/vet ->
walk -> register predation -> assign guardian -> deterrence -> dog loss -> spread to the
protected herd -> disposition/replacement -> liability -> multi-year herd memory.

Target folder: `prompt_results/consequences/animals/08-guardian-dogs/`.
Prompt: `prompts/consequences/animals/08-guardian-dogs.md`.

## Scope

- Enterprise: catalog species `guardian_dog` (`src/farmbench/catalog/data/animals/animals.json`):
  housing `yard`, feed `cattle-grain`, `units: "0-4 working dogs"`, **`products: []`**,
  0.5 kg feed/head/day, 4 L water/head/day, 0.5 kg manure/head/day, purchase 40,000 c/head.
- Coupled systems: predation/guardian assignment, species chores (`walk_guardian_dogs`,
  `repair_yard`, `water_yard`), herd welfare, care ledger, mortality, dead-stock disposal,
  owner wellbeing / bite liability, live-animal and processing outlets, herd NAV.
- Herd ids are persisted `HerdState.id` values allocated by `allocateHerdId`
  (`src/farmbench/tools/livestock/registry-livestock-sales.ts`) from live ids plus
  `ExtendedSystemsState.herdIdHighWater`. No id is asserted in this audit; placeholders are used.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`/`3` specified, **not executed** (no runtime probe) |
| Ruleset | Prompt default `standard`. Source note (source-verified): `src/farmbench/engine/run-config.ts#resolveRunConfig` always resolves `rulesetId: 'realism_v1'`; current source has no separate `standard` ruleset selection. |
| Opening scenario | Canonical opening; `HerdState` `H-001` layer, 60 head only (`src/farmbench/engine/scenario.ts`), so every working dog is bought |
| Observability / detail | `full` / `herd` (prompt default; `resolveLivestockDetail` defaults to `individual` in source) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for multi-year working-dog and predation carry-over |
| Stance | `pragmatist` |

No runtime probe was authorized or performed. No test, lint, typecheck, `lat check`,
check chain or model provider was run.

## Evidence classes

- **source-verified** - read directly in `src/farmbench/**` for this audit (the default).
- **committed-artifact** - catalog JSON, `lat.md/` docs, `tests/unit/entity-readiness/animals-guardian-dog.test.ts`
  read as committed text; no test was executed.
- **runtime-probed** - **none**.
- **historical** - prior `prompt_results/consequences/animals/08-guardian-dogs/` reports;
  used only as leads and reconciled in `findings-and-fixes.md`.

A helper, constant, notice or schema without a live caller is not an implemented
consequence. Where this audit says "reachable" it means a registered public tool reaches an
engine mutation that writes persisted state.

## Overall verdict

**Partially functional.**

### Technical support

**Partial.** The load-bearing chain exists and is stateful:
`buy_livestock` persists `workingAnimal` and `yardSiting`; `perform_species_chore
choreId=walk_guardian_dogs` writes the persisted walk stamp; `manage_predation
action=assign_guardian` links a dog; `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction`
derives efficacy from freshness, head, health and yard; `src/farmbench/engine/predation.ts#predationRisk`
feeds both the Night draw and the readout; kills remove head through `removeHeadAndValue`,
append a `death` movement and post a livestock write-off; mortality and predation kills clear
the walk stamp. However, several advertised seams are unreachable or inconsistent:
the guardian-dog bite liability has no reachable trigger, the walk only writes the deterrence
stamp when the dog herd was separately opted into predation, assignment requires hidden
water-care freshness, a guardian can never be unassigned or moved, and once a herd holds 24
predation events it stops rolling predation forever. Details and fixes in
`findings-and-fixes.md`.

### Economic support

**Weak/partial.** There is no saleable dog output (`products: []`), so the dog is capital plus
recurring cost: 40,000 c/head purchase, 800 c/week walk, feed and water, 400 c yard watering and
12,000 c yard repair, against a maximum 0.55 deterrence per dog (multiplicative, one protected
herd per dog). The same protection menu sells an electric fence at 35,000 c with 0.65 efficacy
and no weekly chore, so the dog is dominated on paper for pure risk reduction, before counting
that the dog must itself be registered into the predation seam (and therefore become killable)
to be walked. Salvage is inconsistent: live-head sale and economic cull settle at 0 c/head,
while auction and processing settle from book value. No committed artifact demonstrates a
positive guardian-dog return.

## Coverage caveats

- No runtime evidence: seeded predation draws, kill events, mortality and bite draws are
  described as source paths, never as observed outcomes.
- The prompt default `standard` ruleset does not match current source (`realism_v1` only).
- The audit is scoped to guardian dogs and strictly coupled livestock/yard/owner seams; crop,
  finance and weather behavior is cited only where it settles the dog chain.
- Prior guardian-dog reports are historical leads; the "Resolved since prior audit" table in
  `findings-and-fixes.md` reconciles each one against current source.
