# Stage 4 — Live damage path (`deer`)

**Verdict: Partially functional** — the damage reaches persisted stand quality and the harvested lot at source, but the status surface publishes an exact hidden-truth-derived factor after sightings go stale (WLD-DEER-01).

## Evidence matrix

| Gate | Evidence (exact source symbol) | Class | Verdict |
|---|---|---|---|
| Exposed | `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor(field, clock, seed, policy?)`; `agronomy.ts#fieldPestQuality(..., wildlifeFactor = 1, ...)` | source-verified | pass |
| Reachable | `wildlife.ts:510-512` — returns exactly `1` when `field.wildlife === undefined` or `daysPlantedFor(field, clock) < 0` (opt-in seam, unplanted field neutral) | source-verified | pass |
| Executed | `agronomy.ts:1742` passes `wildlifeFieldFactor(field, context.completedClock, seed)` as the trailing `wildlifeFactor`; `agronomy.ts:1050-1056` validates it is finite and `0..1`; `agronomy.ts:1062-1063,1086-1088,1101-1107` multiply quality by it | source-verified | pass |
| Effective | `wildlife.ts:516-529` — per species: vulnerable-day gate, pressure ≥ `economicThresholdForSpecies`, `remaining = wildlifeDamageRemainingForSpecies`, `damage += pressure × damagePerAnimalDay × remaining`, `capped = min(0.18, damage)`, factor `= round((1 − capped) × 1000)/1000` | source-verified | pass |
| Effective (reaches lot) | `pestQuality: pestQ` at `agronomy.ts:2033` → `phenology.ts#advanceFieldCrop` → `#dailyQualityProduct` (`:782-785`) → `#seasonQualityIndex` (`:816,1027-1060`) → `biologicalYieldPerAcre` (`:818-824`) → `crop-completion-harvest.ts#applyHarvestCompletion` → `harvest.ts#harvestToInventory` lot | source-verified | pass (path) / not re-probed (magnitude) |
| Observable | `wildlife.ts#wildlifeObservation` noise never publishes hidden `wildlifePressure`; `observe-alerts.ts:3931-3970` publishes only observed pressure with `settlementInput: false` | source-verified | pass |
| Leak caveat | `registry/wildlife.ts:204-219` — `get_wildlife_status` falls back to hidden `wildlifePressure` for `decisionValues` on a stale sighting and publishes exact `fieldDamageFactor` | source-verified | **partial** — WLD-DEER-01 |
| Settled | NAV/lot consume persisted stand quality, not a caller label (`crop-completion-harvest.ts`, `market-sale-paths.ts`); no runtime reconciliation of avoided damage | source-verified (path) | partial |

## Complete trace

- **Public tool/action & schema:** `get_wildlife_status` (order 91.3, phase `'*'`, readOnly, generated schema `fieldId`/`field_id`) publishes `fieldDamageFactor` and `observedPressure`. `scout_wildlife` (order 91.1) is the opt-in that creates the seam via `recordWildlifeObservation`; its description explicitly warns that scouting activates the damage model.
- **Registration & availability predicate:** both from `wildlifeToolEntries` (`registry.ts:155` single spread); duplicate throw `registry.ts:908-917`; provider-visible; no `available`/`prerequisite`; `field_work` dry-run wrapping.
- **Handler:** `agronomy.ts#createAgronomySystem` field pass at `agronomy.ts:1691-1755` computes `pestQ` and passes it to `advanceFieldCrop` at `agronomy.ts:1996-2044`; `registry/wildlife.ts#get_wildlife_status.invoke` computes the displayed factor at line 219.
- **Engine mutation:** `agronomy.ts#advanceFieldCrop` writes `dailyQuality`, `cumulativeQuality` and `biologicalYieldPerAcre` onto `field.cropStand`; `wildlifeFieldFactor` itself is pure. For deer, `requireControl` is false in normal runs (`policy !== 'strict'` and `strictDamageGate !== true`), so damage applies even with no control once the seam exists; `strict` gates it to controlled fields only (`wildlife.ts:513-514,525`).
- **Scheduler/Night caller:** `tick.ts#runTick` advances the clock then runs systems in `CANONICAL_SYSTEM_ORDER` (`clock, climate, events, scheduler, agronomy, …`), calling the agronomy field pass with `context.completedClock` (the pre-advance clock), so run-day coordinates stay consistent with scouting/status reads.
- **Persisted state & invariants:** the factor is never persisted; only stand quality is. `state/invariants-extra.ts:566-595` bounds the wildlife seam. `agronomy.ts` mutates fields immutably and `runTick` re-checks invariants.
- **Observation/alert:** observation publishes noisy pressure only (advisory basis); the status tool's exact `fieldDamageFactor` is the leak — WLD-DEER-01. Alerts come from `wildlife.ts#wildlifeAlerts` via `observe-views.ts:5041`.
- **Ledger/NAV settlement:** no money moves on the damage path itself; the reduced `biologicalYield`/lot quantity and quality flow into revenue at harvest and therefore into cash and NAV (`scoring.ts#computeNav` NAV basis, dual holding/liquidation marks per `README.md`). No runtime NAV reconciliation was performed.

Damage is **not** confined to a scouting note: the `pestQuality → cumulativeQuality → biologicalYield → lot` chain is live at source. WLD-DEER-01 is the open defect; see `findings-and-fixes.md`.
