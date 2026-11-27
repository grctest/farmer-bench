# Stage 6 — Breeding and lifecycle timing (too early / too late)

**Stage verdict:** Partially functional. The 21-day incubator seam, Night hatch roll and placement are live, and the 63-day/3.5 kg curve is internally consistent; but placement never stamps the herd's age, disconnecting every age-keyed broiler mechanic.

## What the stage must do

Incubator egg → 21-day `advanceHatcheryNight` → `placeChicks` → ~63-day grow-out to 3.5 kg at market; growth 3.5 kg in 63 days, FCR 1.8, mortality 0.0007/day; the same hatchery seam as layers; `weightAtAgeKg`/`SPECIES_GROWTH_CURVES` actually reach 3.5 kg near day 63; too-early sale forfeits live weight (no daily accrual); too-late wastes feed; the whole cycle fits 365 days; a second batch can start immediately.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| `INCUBATION_DAYS = 21`, `BROILER_GROWOUT_DAYS = 63` | `poultry.ts:22-25` | source-verified |
| `setIncubatorEggs` capacity 500 eggs, 12 batches | `poultry.ts:30-31,148-195` | source-verified |
| `advanceHatcheryNight` resolves at ≥21 days Night | `poultry.ts:198-265`; `labor-system.ts:598` | source-verified |
| `placeChicks` raises head, checks housing cap | `poultry.ts:268-320` | source-verified |
| **Placement does not set `daysSinceBirth`** | `poultry.ts:310-319` | source-verified (gap) |
| Growth curve 3.5 kg @ 63 d, FCR 1.8, mortality 0.0007/d | `livestock-growth.ts:40-51,142-166`; `livestock-health.ts:164-189,232-243` | source-verified |
| `weightAtAgeKg` live callers (cohorts/detail only, not hatchery placement) | grep: `livestock-cohorts.ts:265,605`, `livestock-detail-tick.ts:143` | source-verified |
| Batch `rearing → finish` at 63 d from `placementDay` | `poultry.ts:465-520` (`advanceLayerProgramNight`) | source-verified |
| 21+63 = 84 d < 365; second batch possible | source arithmetic; 12-batch cap, `MAX_POULTRY_BATCHES` | source-verified |
| Runtime 84-day fixed-seed cycle | not re-probed | not re-probed |

## Full trace

**Public tool / action + schema.** `manage_poultry` (`tools/registry/poultry.ts:23-217`), domain `livestock`, action `manage_poultry`, phase `M/A/E`, hand-written schema: `action` enum `['register','set_eggs','place','light','molt','status']`, `herdId`/`herd_id`, `batchId`/`batch_id`, `eggs`, `hours`, with `allOf.anyOf` required-argument alternatives (`:33-105`). Tool re-exports `registerPoultryCycle`, `setIncubatorEggs`, `placeChicks`, `poultryAlerts`.

**Registration / availability predicate.** Single entry at order 94.93; no `available`/`prerequisite` — `status` works without a herd, mutating actions return `NOT_FOUND`/`WRONG_SPECIES`/`NOT_READY`. `providerVisibleTools` includes it (not a placeholder). `registerPoultryCycle` accepts `layer` or `broiler` only (`poultry.ts:111-113`); a broiler herd with `head > 0` gets **no** seeded batch (`:117-135`), unlike layers.

**Handler.** `setIncubatorEggs` (`:148-195`) checks capacity/cash, posts `eggs × 120¢` to livestock/cash, creates `kind: 'broilers'`, `phase: 'incubating'` batch. `advanceHatcheryNight` (`:198-265`) rolls fertility 0.85 × noise × contamination, sets `phase: 'rearing'`. `placeChicks` (`:268-320`) requires `rearing`, `hatched ≥ 1`, `birdCount === 0`, checks housing cap, then increments `herd.head` and stamps batch placement.

**Engine mutation.** `placeChicks` persists `herd.head += batch.hatched` and `poultryCycle.batches[i]` with placement stamps (`poultry.ts:310-319`). It does **not** write `herd.daysSinceBirth` (BR-02). `advanceLayerProgramNight` moves a `broilers` batch from `rearing` to `finish` after `BROILER_GROWOUT_DAYS` (`:480-494`) but does not change head or weight.

**Scheduler / Night caller.** `advanceHatcheryNight` and `advanceLayerProgramNight` are both called by `runNightDomainPasses` (`labor-system.ts:598-599`) in the labor Night pass. `createLivestockSystem` advances the herd's weight/health each phase tick (`livestock.ts:510`).

**Persisted state + invariants.** `herd.poultryCycle.batches` validated by `assertPoultryState` (`invariants-livestock.ts:228-260`): ≤12 batches, unique ids, `hatched ≤ eggsSet`, phases in set, photoperiod 8–18. `herd.daysSinceBirth` is optional and unbounded by that check.

**Observation / alert.** `poultryAlerts` emits `poultry:place:<batch>` (high, "call manage_poultry action:place") and `poultry:hatch:<batch>` when incubation is due (`poultry.ts:550-574`); `HATCH_COMPLETE` notice (`:245-262`). `herdDecisionProjection.nutrition.readyForMarket` comes from `cohortStatus` (`observe-alerts.ts:1434,1466`) which falls back to `ageFromWeightDays` when `daysSinceBirth` is absent (`livestock-health.ts:252-259`).

**Ledger / NAV settlement.** Egg set posts `{livestock debit, cash credit}` (`poultry.ts:52-72,186`). Placement is free (`costCents: 0`). Growth raises neither cash nor NAV — `enterpriseDailyOutput` returns `live_sale_only / unitsPerDay 0` for broiler (`livestock-depth.ts:428-464`, advisory-only with no caller); NAV keeps herd at book value until sale (`zone-observability.ts:308-345`).

**Exact source symbols.** `INCUBATION_DAYS` `poultry.ts:22`; `setIncubatorEggs` `:148`; `advanceHatcheryNight` `:198`; `placeChicks` `:268`; `advanceLayerProgramNight` `:466`; `SPECIES_GROWTH_CURVES` `livestock-growth.ts:37`; `weightAtAgeKg` `:142`; `cohortStatus` `livestock-health.ts:246`. All `source-verified`.

## Gate detail

- **Exposed / Executed / Settled:** pass — single schema-rich tool, Night hatch caller, balanced egg cost.
- **Reachable:** partial — a 300–2,500 batch needs multiple 500-egg batches and housing cap; a broiler herd with `head > 0` is not seeded (BR-01).
- **Effective:** partial — head grows, but the age clock that drives ration phase (stage 3), brooder assessment (stage 4) and cull age (stage 9) is never stamped (BR-02).
- **Observable/recoverable:** pass — hatch/place alerts with enabling tools.
- **Repeatable/economical:** pass (source) — 12-batch cap and 84-day cycle fit 365 d; runtime not re-probed.

## Findings touching this stage

BR-02 (High), BR-01 (High). See `findings-and-fixes.md`.
