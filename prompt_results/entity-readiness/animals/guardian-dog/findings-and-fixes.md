# Findings and fixes — guardian dog

Source-first findings from the current tree. All are **source-verified [S]**; runtime not re-probed. Severity key: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

Counts: **Critical 1, High 3, Medium 3, Low 2** (9 findings).

---

## GD-01 — Critical — Guardian dog has no effect on guarded enterprises (advertised-capability-dead core loop)

`predationRisk(seed, herd, clock)` computes the guardian reduction as `guardianWalkReduction(herd, clock)` on the herd being evaluated. The only writer of the walk stamp is `performSpeciesChore`, which is species-gated to `working_dog`. Therefore the reduction can only ever apply to the dog herd's own predation seam; a sheep/cattle flock's `predationRisk`, realized kills and ledger never reflect a dog. `installPredatorControl`'s `guardian_dog` control is explicitly filtered out of the efficacy product, so installing it on a protected herd does nothing either. Source symbols: `src/farmbench/engine/predation.ts#predationRisk` (`:264-315`, filter at `:298-300`, guardian at `:305`), `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` (`:349-370`), `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (`:263-296`).

**Fix.** Add an explicit linkage from a guarded herd to one or more live, worked `guardian_dog` herds: e.g. a `guardianHerdIds` field on `HerdPredationState`, populated by a `manage_predation action=assign_guardian` handler that validates the target herd is a `guardian_dog` with `head > 0`, `healthPct >= 70`, and a fresh walk. Change `predationRisk` to compute `guardianWalkReduction` over those referenced dog herds (not the evaluated herd) and stop filtering guardian controls if they are to be the authoritative carrier. Keep the reduction bounded and seeded consistently with the Night draw.

- **Positive regression.** Fixed seed, identical protected sheep herd: arm A (0 dogs) vs arm B (1 walked, healthy dog assigned) must show a strictly lower `predationRisk(...).probability` in B and, over a seeded 365-day run, fewer `PREDATION_EVENT` kills for the protected herd; killing or unworking the dog must raise the risk back toward arm A.
- **Negative regression.** With no dog assigned, or with `guardianHerdIds` pointing at a dead (`head === 0`) or stale-walk dog, protected-herd `predationRisk` must equal the no-dog baseline; `manage_predation action=assign_guardian` on a non-dog herd must be rejected with a specific code and leave state unchanged.

## GD-02 — High — 0–4 working-dog limit is not enforced

`HERD_CAPACITY_CAPS` and `HERD_HOUSING_CAPS` have no `guardian_dog` entry, and both buyers fall back to 100 (`registry-livestock-sales.ts:1156`, `livestock-tick.ts:747`, `livestock-welfare.ts:93`). The catalog `units: "0-4 working dogs"` is descriptive only; a fifth dog is accepted. Source symbols: `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS` (`:1044`) and `#buyLivestock` (`:1156,1185`), `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` (`:7-15`).

**Fix.** Add `guardian_dog: 4` to both cap tables (single-sourced from a shared constant to avoid the documented duplication drift), and add a specific `WORKING_DOG_LIMIT_EXCEEDED` code with `{speciesId, cap, currentHead, requested}` data when `currentHead + head > cap`. Do not let an arbitrary `housingId` bypass the species cap: enforce the species cap before the structure capacity check.

- **Positive regression.** Buy 4 dogs across repeated `buy_livestock` calls succeeds; herd `head === 4`; density at 4 uses cap 4 in `herdWelfare`.
- **Negative regression.** A fifth dog returns `WORKING_DOG_LIMIT_EXCEEDED`, posts no ledger entry, and leaves `head` and `valueCents` unchanged; supplying a large `housingId` cannot evade the cap.

## GD-03 — High — A dead or unhealthy dog keeps its full protective effect

`guardianWalkReduction` reads only the walk stamp and an optional control `conditionPct`; it never reads `head` or `healthPct`. A dog killed by predation (`head` reduced to 0 at `predation.ts:576`) or made ill still yields up to 0.55 reduction for up to 30 days after its last walk. Source symbols: `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` (`:349-370`), `src/farmbench/engine/predation.ts#advancePredationNight` (`:568-583`).

**Fix.** Gate the helper on live, fit stock: multiply by `Math.min(1, herd.head)` and a health factor (e.g. `clamp((healthPct - 40)/30, 0, 1)`), so head 0 or health ≤ 40 yields zero. Have `advancePredationNight` and any mortality path clear or invalidate the walk stamp when the last head dies, so the next tick's `predationRisk` rises immediately. Add an invariant that a walk stamp with `head === 0` is invalid.

- **Positive regression.** Walked healthy dog: `guardianWalkReduction > 0`; after `head` → 0 on the next tick, `guardianWalkReduction === 0` and protected-herd risk rises.
- **Negative regression.** Setting `healthPct` to 30 without a walk, or forging a walk stamp on a zero-head herd, yields zero reduction and (with the new invariant) fails `assertStateInvariants`.

## GD-04 — High — Installed `guardian_dog` predator control is a 60,000¢ no-op money sink

`PREDATOR_CONTROLS.guardian_dog.costCents = 60_000` and `installPredatorControl` posts that cost, but `predationRisk` filters `guardian_dog` controls out of its efficacy product, so the payment buys no measurable risk change. Adjacent to the separate 40,000¢/head purchase price (GD-09). Source symbols: `src/farmbench/engine/predation.ts#PREDATOR_CONTROLS` (`:80-85`), `#installPredatorControl` (`:365-413`), `#predationRisk` (`:298-306`).

**Fix.** Either remove the `guardian_dog` entry from `PREDATOR_CONTROLS` and the tool description's valid-control list (so dogs are acquired only through `buy_livestock` and affect risk only through GD-01's assignment path), or make the installed control the authoritative carrier by removing the filter and deriving its `conditionPct` from the assigned dog's live/worked state. In both cases stop double-charging.

- **Positive regression.** After the preferred fix, `manage_predation action=install controlId=guardian_dog` is rejected with `UNKNOWN_PRODUCT` and posts no ledger row; the dog's protection comes from buy + assign + walk.
- **Negative regression.** No path posts 60,000¢ for a guardian control that leaves `predationRisk(...).probability` unchanged; a paid control that does not move risk fails a counterfactual assertion.

## GD-05 — Medium — Provider-facing schemas omit `choreId`, `controlId` and `permit`

`manage_predation` and `perform_species_chore` have no hand-written `inputSchema`; their exported closed schemas are built from `fallbackArgKeysFor`, which includes `action`/`herdId` but not `choreId`, `controlId` or `permit`. Dispatch validation is non-closed and tolerates the extra keys, so a caller who guesses them works, but a schema-conformant provider cannot express the advertised actions. Source symbols: `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` (`:422-571`), `#fallbackArgKeysFor` (`:574-590`), `src/farmbench/tools/registry.ts#fallbackInputSchema` (`:243-256`), `src/farmbench/tools/registry/species-husbandry.ts` (`:38-56`), `src/farmbench/tools/registry/predation.ts` (`:22-145`).

**Fix.** Add `choreId`, `chore`, `controlId`, `control_id`, `permit`, `method` to `COMMON_TOOL_ARG_KEYS` (or add explicit `TOOL_ARG_KEYS_BY_NAME` entries for `perform_species_chore` and `manage_predation`) so `exportToolSchemas` exposes typed properties, and add required-alternative groups in `REQUIRED_TOOL_ARGS` for `choreId|chore` and `controlId|control_id`.

- **Positive regression.** `exportToolSchemas()` entries for both tools contain the required properties, and a provider using only those properties can successfully execute `walk_guardian_dogs` and `install controlId=guardian_dog`.
- **Negative regression.** Omitting `choreId` or `controlId` yields a structured `VALIDATION_ERROR` from `validateToolArgs` before any cash is charged, rather than a handler-level no-op.

## GD-06 — Medium — Dog manure overstated 50× in the storage seam

The daily tick correctly writes `animal.daily_manure_kg_per_head / 4` (0.125/tick = 0.5 kg/day), but `manure-storage.ts#dailyManureKg` calls `manureForDays(calibratedSpecies(herd.speciesId), head, 1)`, and `calibratedSpecies` maps unknown species to `beef_cow_calf` (25 kg/day/head). The storage fill and `dailyGenerationKg` readout are therefore 50× the catalog value for dogs. Source symbols: `src/farmbench/engine/manure-storage.ts#calibratedSpecies` (`:184-189`) and `#dailyManureKg` (`:267-273`), `src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` (`:41-80`), `src/farmbench/engine/livestock-tick.ts` (`:1087`).

**Fix.** Add a `guardian_dog` entry to `CalibratedSpeciesId`/`SPECIES_LIFECYCLE_BASELINES` with `manureKgPerHeadPerDay: 0.5` (and a provisional FCR/mortality consistent with a working adult), and handle it explicitly in `calibratedSpecies`; alternatively, make `dailyManureKg` sum `herd.manureKg` deltas so there is one authority.

- **Positive regression.** One dog for one day yields `dailyManureKg === 0.5` (within rounding) and the storage fill matches the herd's tick-accrued `manureKg`.
- **Negative regression.** An unknown species still falls back safely without a crash or a 25 kg/day mint; `assertStateInvariants` rejects negative or duplicated manure stock.

## GD-07 — Medium — No persisted working-animal classification or yard/shelter state consumed by predation

The catalog's `cycle: "working animal"` is a description, and the only persisted classification (`speciesDetail.kind = 'working_dog'`) is read solely by species chores. The buy path stores only `housing: 'confined'|'range'` plus an optional `housingId`; no secure-yard, shelter or reach-to-herd state exists for the dog, so "worst siting" has no simulation consequence beyond generic density. Source symbols: `catalog/data/animals/animals.json:134,136`; `src/farmbench/engine/species-husbandry.ts#detailKindFor` (`:159-166`); `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` (`:1142-1155,1312`); `src/farmbench/engine/livestock-welfare.ts#herdWelfare` (`:93-113`).

**Fix.** Persist a `workingAnimal` flag and a `yardSiting` seam (secured, shade/shelter, water, assignment to guarded herd ids) on the dog herd at purchase; have `guardianWalkReduction` and `herdWelfare` read it, with unsheltered/unreachable sitings reducing or zeroing the dog's effect and raising a thermal/health alert.

- **Positive regression.** A secured, sheltered yard adjacent to the guarded herd yields full dog efficacy and no siting alert.
- **Negative regression.** An unsecured/unshaded or unassigned yard yields zero efficacy and a specific alert naming the enabling tool; no crash when `HERD_HOUSING_CAPS` lacks a dog entry.

## GD-08 — Low — Documented symbol loci have drifted (`ANIMAL_IDS`, `CARE_TASK_SPECS`)

Prompt §4 names `catalog/schemas.ts#ANIMAL_IDS` (does not exist; animal ids are `Type.String`) and `engine/care.ts#CARE_TASK_SPECS` as the home of `walk_guardian_dogs` (the walk lives in `species-husbandry.ts#SPECIES_CHORES`). Behavior is present, but the documented lookup path is wrong for tool/symbol-driven validation. Source symbols: `src/farmbench/catalog/schemas.ts:275-302`, `src/farmbench/engine/care.ts:19-31,48-117`, `src/farmbench/engine/species-husbandry.ts:92-135`.

**Fix.** Either add a canonical `ANIMAL_IDS` closed union plus `AnimalIdSchema` used by `AnimalDefinitionSchema`, or correct `lat.md/catalog-domains.md` and `lat.md/livestock-systems.md` to point at the real data-driven registration. Re-export or cross-reference `SPECIES_CHORES.walk_guardian_dogs` from `care.ts` if that is the intended discovery surface, or correct the prompt/doc expectation.

- **Positive regression.** `ANIMAL_IDS` resolves to a union containing `guardian_dog`, and schema validation rejects an unknown animal id; a symbol lookup for the walk chore resolves at the documented path.
- **Negative regression.** Adding a malformed animal id to the catalog fails `parseAnimalCatalog` with a specific error, and no duplicate-id row is accepted.

## GD-09 — Low — Two different guardian-dog prices (40,000¢ vs 60,000¢)

The catalog charges 40,000¢/head for acquisition while `PREDATOR_CONTROLS.guardian_dog.costCents` charges 60,000¢ for the same advertised thing. Even after GD-04 removes the second path, the doc/catalog drift should be resolved explicitly. Source symbols: `catalog/data/animals/animals.json:146`, `src/farmbench/engine/predation.ts:80-85`.

**Fix.** After GD-04, remove the 60,000¢ constant or alias it to the catalog purchase price via a single authority; document that a dog is a one-time capital acquisition with no separate "installation" charge.

- **Positive regression.** One canonical price of 40,000¢ is published and used by every dog-related posting; no second dog price exists in source or tool descriptions.
- **Negative regression.** A tool or invariant that still references a 60,000¢ dog cost fails a grep/gate check or a source-derived assertion.
