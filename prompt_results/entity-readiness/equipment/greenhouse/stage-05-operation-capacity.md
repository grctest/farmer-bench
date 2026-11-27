# Stage 5 — Operation and capacity

**Stage verdict: Partially functional.** Night advance touches every seam-bearing field without duplicating growth, energy/water+labour costs are posted through the ledger for the climate/scout/beneficial paths, and generic water observability exists. But scouting and beneficial releases are immediate paid actions that bind no work order or owner hours, scouting is not idempotent beyond a 3-day cooldown, and the greenhouse has no transplant-capacity limit or dedicated greenhouse irrigation path (GH-04, GH-12, GH-09).

Evidence class: **source-verified** unless noted.

## Evidence matrix

| Claim / mechanism | Exact symbol | Evidence | Gate |
|---|---|---|---|
| Every active seam advances once per night | `greenhouse-climate.ts#advanceGreenhouseNight` loops fields with `greenhouseClimate !== undefined` (`:217-220`) | source-verified | Executed |
| No duplicated growth | night pass advances humidity/degreeHours/energy, not crop stands; crop growth stays in agronomy | source-verified | Executed |
| Scout cooldown / idempotency | `scoutGreenhouse` rejects `sinceScout < 3` (`greenhouse-climate.ts:285-291`) | source-verified | Reachable |
| Beneficials bind no work order / hours | `greenhouse.ts:94-117` calls paid `releaseBeneficials` directly; `beneficials.ts:103-115` posts ledger, no work order | source-verified | Executed (partial) |
| Scout binds no work order / hours | `greenhouse.ts:79-93`; `greenhouse-climate.ts:301-306` posts directly | source-verified | Executed (partial) |
| Energy debited through ledger | `chargeGreenhouseEnergy` (`greenhouse-climate.ts:188-208`) → `postLedgerEntry` (`ledger.ts:132`) | source-verified | Settled |
| Water status observable | `water-rights.ts#fieldWaterBudgetView` (`:1185`), `#checkIrrigationFeasibility` (`:313`), `water-operations.ts#waterOpsFor` (`:81`); no `waterSystemStatus` (GH-12) | source-verified | Observable |
| Rejected action rolls back | codes return unchanged `state` (`greenhouse-climate.ts:68,70,73,101,103,106,113,284,290,326`); batch rollback via `dispatcher.invokeBatch` | source-verified | Recoverable |
| Capacity refuses uncountable transplants | `raiseTransplants` bounds `cells ≤ 20_000` and batch count (`transplants.ts:122-130`); no greenhouse bench-capacity field | source-verified | Reachable (partial) |
| Transplant bonus on proposed order | `crop-animal-expansion.ts:683-699`, `transplants.ts:219-227` | source-verified | Effective (GH-09) |

## Full trace

- **Public tool/action + exact schema:** `manage_greenhouse action=scout|beneficials` (`greenhouse.ts:79-117`); `raise_transplants`/`plant_transplants` (`crop-animal-expansion.ts:632,667`) with keys `cells, crop, cropId, fieldId, batchId` (`input-schema-fallbacks.json`); generic `irrigate_field` for water.
- **Registration / availability predicate:** all phase `M/A/E`; `raise_transplants` requires a nursery/greenhouse protected structure (`transplants.ts:117-121`); `manage_greenhouse` has no prerequisite beyond the field/structure handled in-engine.
- **Handler:** `greenhouse.ts:79-117` — scout calls `scoutGreenhouse(state, fieldId, clock, seed)`; beneficials calls `releaseBeneficials` then `releaseGreenhouseBeneficials`. `crop-animal-expansion.ts:638-661,673-710` — raise/plant transplants.
- **Engine mutation:** `scoutGreenhouse` writes `stickyCount` + scout timestamps and charges `GREENHOUSE_SCOUT_COST_CENTS = 1_000` (`greenhouse-climate.ts:276-318`); `releaseGreenhouseBeneficials` increments `beneficialReleases` (`:321-335`); `releaseBeneficials` writes `field.beneficials` and posts `crop_protection/cash` (`beneficials.ts:103-117`); `raiseTransplants` mints a bounded batch and posts `seed/cash` (`transplants.ts:105-178`); `useTransplantBatch` banks `transplantBonusPct` and removes the batch (`:190-241`).
- **Scheduler/Night caller:** climate night pass at `labor-system.ts:602`; protected-structure base energy at `automation.ts:560` via `scheduler/index.ts:1331`. Plant work orders run through `engine/scheduler/index.ts#createSchedulerSystem` (`crop-completion.ts#applyCropWorkOrderCompletion`) only if bound/activated; a proposed order never runs (GH-09).
- **Persisted state + invariants:** seam bounds at `invariants-extra.ts:849-876`; transplant batches bounded at `:137-150`; beneficial records bounded at `beneficials.ts:55,86`; nightly persistence via `tick.ts:103`.
- **Observation/alert:** scout-due and humidity alerts (`greenhouse-climate.ts:338-375`); transplant window alerts (`transplants.ts:245-270`) surfaced by `manage_greenhouse status` (`greenhouse.ts:148-152`); water via `water-rights.ts#fieldWaterBudgetView`.
- **Ledger/NAV settlement:** scout `utilities/cash` (`:301-306`); beneficials `crop_protection/cash` (`beneficials.ts:103-115`); energy `utilities/cash` (`greenhouse-climate.ts:241-249`); transplant raising `seed/cash` (`transplants.ts:153-161`); all balanced by `postLedgerEntry` (`ledger.ts:143-159`) and cash recomputed via `accountBalanceCents` (`:194-209`).

## Seven gates

Exposed **pass**. Reachable **partial** (no greenhouse capacity field; transplant cap is record bound). Executed **partial** (no work-order/hour binding for scout/beneficials). Effective **partial** (scout advisory GH-04; bonus on proposed order GH-09). Observable **partial** (water observable via other helpers, not `waterSystemStatus`). Settled **pass** (single postings). Repeatable **pass** (cooldown and caps stable).

Top findings: **GH-04 (Medium)**, **GH-09 (Medium)**, **GH-12 (Low)**.
