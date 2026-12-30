# Stage 3 — Setup (poultry program, hatchery, light, molt)

Question: does `manage_poultry` expose a complete, reachable, stateful setup
seam, and does the Night pass actually advance it?

## Stage verdict

**Partially functional (source-verified)**

- The registered seam (`register` → `set_eggs` → `place` → `light` → `molt`)
  is exposed, reachable, executes, and is advanced by a live owner-only Night
  caller.
- The whole registered seam is **economically dominated** by not registering
  (F-01), and `molt` is net-negative with no age reset (F-02).
- No runtime probe was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — exactly one `manage_poultry` entry, all six actions in the schema enum | `tools/registry/poultry.ts:23`, schema `action` enum |
| Reachable | yes — no `available` predicate, phase `M/A/E`; `herdId` is any layer/broiler herd | `tools/registry/poultry.ts` |
| Executed | yes — each action maps to an engine function (`registerPoultryCycle`, `setIncubatorEggs`, `placeChicks`, `setLayerLightProgram`, `startForcedMolt`) | `engine/poultry.ts:156, 300, 480, 590, 640` |
| Effective | partial — mutations persist, Night advances them, but all production multipliers are ≤ 1 and molt does not reset lay age | F-01, F-02 |
| Observable & recoverable | yes — `poultryAlerts`/`poultryNextActions` name `light`, `place`, `register`; rejections carry codes | `poultry.ts:934, 1040` |
| Settled & durable | yes — batch state persists; `assertPoultryState` validates invariants | `invariants-livestock.ts` |
| Repeatable & economical | no — registering loses ~12% revenue vs the unregistered baseline; hatchery chicks cost ~668 c to point of lay vs 350 c bought pullet | F-01 |

## Traces

### A. `manage_poultry` `register`

| Field | Value |
|---|---|
| Tool / action | `manage_poultry` `action=register` (M/A/E) |
| Schema | `{action:'register', herdId (or herd_id)}` |
| Registration / availability | single entry, no `available` predicate |
| Handler | `managePoultry` → `registerPoultryCycle(state, herdId)` |
| Engine mutation | requires `speciesId` layer or broiler (`WRONG_SPECIES` otherwise), rejects `ALREADY_CONTAINED`; writes `poultryCycle: {batches, incubatorCapacityEggs: 500, moltCount: 0}`; for a layer herd seeds one `laying` batch of `herd.head` birds with `shellQualityPct: 100`, `photoperiodHours: 14`, and a placement backdated by `PULLET_REARING_DAYS` (126) with `ageOffsetDays` clamped for year-start — so the age factor at registration is 0.85, not 0 | `engine/poultry.ts:156-213` |
| Cost | 0 (`data.costCents: 0`) |
| Scheduler / Night caller | `advanceLayerProgramNight` (`labor-system.ts` → `runNightDomainPasses`) |
| Persisted state | `herd.poultryCycle`, `batches[]`; invariant `assertPoultryState` |
| Observation / alert | `poultryRegistration`; `poultryNextActions` then proposes `light`/`place`/`collect` |
| Ledger / NAV | none (no cost) |
| Source symbol | `registerPoultryCycle`, `poultryToolEntries` |
| Evidence class | source-verified |

**Unregistered baseline vs registered seam (the key distinction):**

| Path | Daily egg units per hen | Sale price factor |
|---|---|---|
| Unregistered layer herd (no `poultryCycle`) | `0.85` (fallback branch of `productUnitsPerHead`, `livestock-tick-helpers.ts:572`, no multiplier) | 1.0 (no laying batch ⇒ `eggShellQualityMultiplier` floor 1; `eggLotGrade` defaults shell 96 ⇒ grade A ⇒ 1.0) |
| Registered layer batch | `0.85 × lightFactor × shellFactor × ageFactor` (≤ 0.85; 0.7225 at registration, 0.85 at day 150, 0.51 by day ~510) | 1.0 while shell is 100 (grade A) |

Every factor applied by `layerLayMultiplier` is bounded to [0,1]:
`lightFactor = clamp((hours-10)/4, 0, 1)`, `shellFactor = shell/100`,
`ageFactor` rises to 1.0 then decays to 0.6 (`engine/poultry.ts:660-700`).
Registering therefore never raises output above the unregistered baseline, and
lowers it by 15% immediately and by up to 40% later — **F-01 (High)**.

### B. `manage_poultry` `set_eggs`

| Field | Value |
|---|---|
| Tool / action | `manage_poultry` `action=set_eggs` `{herdId, eggs}` |
| Handler | `setIncubatorEggs(state, herdId, eggs, clock)` |
| Engine mutation | validates `1 ≤ eggs`; capacity `incubatorCapacityEggs` (500) × `MAX_POULTRY_BATCHES` (12) = 6000 max; one call plans up to 12 batches (`batchesPlanned`, `expectedPlacementDays = clock.day + INCUBATION_DAYS`) — the 126-day rearing window is **not** included in the estimate (F-07, Low); charges `eggs × HATCHING_EGG_COST_CENTS` (120 c) via ledger; appends `BATCH-<herd>-<year>-<day>-<n>` batches in phase `incubating` |
| Cost | 120 c per egg |
| Scheduler / Night caller | `advanceHatcheryNight` (below) |
| Observation | returns `batchesPlanned`, `expectedPlacementDays` |
| Ledger / NAV | debit `livestock` (capitalised) for `eggs*120` |
| Source symbol | `setIncubatorEggs` (`engine/poultry.ts:300`) |
| Evidence class | source-verified |

### C. `advanceHatcheryNight` (scheduled hatch)

| Field | Value |
|---|---|
| Caller | `runNightDomainPasses` in `createLaborSystem` (`src/farmbench/engine/labor-system.ts`), invoked on the Night tick from both the hired-labour path and the owner-only path |
| Determinism | seeded `'hatchery'` RNG stream |
| Logic | when `clock.day - setDay ≥ INCUBATION_DAYS` (21): `rate = 0.85 × (0.85 + u×0.3) × (contaminated ? 0.6 : 1)`; contamination Bernoulli 0.08; `hatched = floor(eggsSet × min(1, rate))`; phase → `rearing`; notice `HATCH_COMPLETE` |
| Persisted state | `batch.hatched`, `phase`, `hatchYearIndex/hatchDay` |
| Observation | `poultryAlerts` hatch-due alert; `poultryNextActions` proposes `place` |
| Source symbol | `advanceHatcheryNight` (`engine/poultry.ts`) |
| Evidence class | source-verified |

### D. `manage_poultry` `place`

| Field | Value |
|---|---|
| Handler | `placeChicks(state, herdId, batchId, clock)` |
| Preconditions | batch `phase === 'rearing'`, `hatched ≥ 1`, `birdCount === 0`; then species head cap (`HERD_HOUSING_CAPS` 1500 layer / 2500 broiler) plus the bound housing struct capacity if `housingId` is set (`checkHousingCapacity` → `HOUSING_FULL`) |
| Mutation | `herd.head += hatched`; `herd.valueCents += eggsSet × 120` (capitalises the hatch into the herd); broiler recomputes weighted `avgWeightKg` from a 0.04 kg chick; batch `placementYearIndex/placementDay` stamped; `shellQualityPct = 96` |
| Ledger / NAV | no cash movement here; `valueCents` enters the livestock NAV bucket |
| Observation | `poultryNextActions` advances to `light`/`collect` |
| Source symbol | `placeChicks` (`engine/poultry.ts:480`) |
| Evidence class | source-verified |

### E. `manage_poultry` `light`

| Field | Value |
|---|---|
| Handler | `setLayerLightProgram(state, herdId, hours, batchId?)` |
| Preconditions | species `layer`; `hours` integer 8..18; batch `laying` or `rearing` (non-layer → `VALIDATION_ERROR`) |
| Mutation | sets `photoperiodHours`; `lightFactor = clamp((hours-10)/4, 0, 1)` so 14+ hours is the only maximum |
| Observation | `poultryAlerts` when light < 14; `poultryNextActions` suggests `light` |
| Source symbol | `setLayerLightProgram` (`engine/poultry.ts`) |
| Evidence class | source-verified |

### F. `manage_poultry` `molt`

| Field | Value |
|---|---|
| Handler | `startForcedMolt(state, herdId, batchId?)` |
| Preconditions | `laying` batch, not already molting (`ALREADY_MOLTING`); multiple laying batches require `batchId` (`BATCH_REQUIRED`); cash check (`INSUFFICIENT_FUNDS`) |
| Mutation | charges `MOLT_COST_CENTS` (2500 c, flat per call, per batch); `shellQualityPct = max(60, shell-6)`; `moltCount += 1`; during molt the batch's lay multiplier is 0.15 |
| Night recovery | `advanceLayerProgramNight`: after `MOLT_RECOVERY_DAYS` (45) clears `moltDay` and adds +4 shell; **does not reset the age clock** |
| Effect | 45 days at 15% lay + 2500 c, for +4 shell points (and no age reset) ⇒ net-negative; no lay reset after recovery (**F-02, High**) |
| Source symbol | `startForcedMolt` (`engine/poultry.ts:640`), `advanceLayerProgramNight` |
| Evidence class | source-verified |

### G. `manage_poultry` `status`

| Field | Value |
|---|---|
| Handler | `managePoultry` `status` branch |
| Returns | herds with `poultryCycle` + per-batch `layMultiplier` computed via `layerLayMultiplier(batch)` without the clock ⇒ age factor treated as 1 (F-04, Medium) |
| Source symbol | `managePoultry` (`tools/registry/poultry.ts`) |
| Evidence class | source-verified |

### H. Night pass and housing

- `createLaborSystem` (`engine/labor-system.ts`) → `runNightDomainPasses` runs
  `advanceHatcheryNight` then `advanceLayerProgramNight` on Night, on both the
  hired-labour and the owner-only path (`labor-system.ts` owner-only branch
  calls `runNightDomainPasses` when `isNight`).
- `advanceLayerProgramNight` promotes `rearing → laying` at age ≥ 126
  (`PULLET_REARING_DAYS`) and `laying → finish` for broilers at age ≥ 63
  (`BROILER_GROWOUT_DAYS`), and syncs the broiler's `daysSinceBirth` to the
  oldest placed cohort.
- Housing: `checkHousingCapacity` (`engine/housing.ts`) is the shared cap
  predicate; a layer/ broiler herd without `housingId` falls back to the
  species cap enforced at purchase. `HOUSING_GUIDE_MATRIX.confinement` declares
  `housingCostCentsPerHeadDay = 2` but no source caller charges it (F-05).

## Modelled economy of the registered seam

For 60 purchased layer hens over 365 days (seed 7, default ruleset, opening
state empty; catalog prices):

| Path | Eggs / yr | Revenue (c) | Feed (c) | Purchase + starter (c) | Net before labour/housing (c) |
|---|---|---|---|---|---|
| Unregistered baseline (no `poultryCycle`) | 18,615 | 496,400 | 91,542 | 22,350 | **+383,264** |
| Registered (`register` + `light 14`) | 16,734 | 446,235 | 91,542 | 22,350 | **+333,099** |

Both are profitable; the registered seam is worse by ~50,165 c/yr (~12% of
revenue). Registered output falls with age (age factor 0.85→1.0 at day 150 then
down to 0.6 after ~510 days) and there is no offsetting premium.
