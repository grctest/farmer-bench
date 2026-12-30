# Stage 4 — Compost boundary

## Scope

Can flower cull actually be used as feedstock for `buildCompostPile`, and is finished
compost mass bounded by `COMPOST_FINISHED_SHARE` rather than created from nothing?

## Status

**Dead/missing for flower cull.** `buildCompostPile` only accepts herd manure/storage
feedstock; no flower-cull path exists. The finished-mass bound itself is correct.

## Probe

- Seed: `--seed 1`.
- Commands:
  - `bun /tmp/flower_audit_probe.ts` (scenario `compost_feedstock_seed1`)
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe.ts`
    (scenario `compost_from_manure_not_flowers`)
  - `bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe2.ts`
    (scenario `compost_windrow_from_manure`)
- Observed (seed 1):
  - `manage_manure { action: "register", facilityId: "PROBE-FAC", kind: "stockpile", capacityKg: 2000 }` → OK.
  - After one Night, `manage_manure { action: "pile", facilityId: "PROBE-FAC", feedstockKg: 1, lotId: "PROBE-CU", feedstockSpeciesId: "cut_flowers" }`
    → `VALIDATION_ERROR` (`additional properties`), no windrow, cull lot untouched.
  - Control: `manage_manure { action: "pile", facilityId: "PROBE-FAC", feedstockKg: 1 }`
    → OK; windrow `COMPOST-0-2-0` with `feedstockKg: 1`, `turnCount: 0`, `cured: false`.
  - `status` shows `windrows` and `facilities`; `dailyGenerationKg: 1`.
  - Ledger: `register` debits cash `-800`; `pile` charges owner-hours only
    (`ownerHoursCharged: 1.5`); no flower-cull debit.

## Source symbols inspected

- `src/farmbench/engine/manure-storage.ts#buildCompostPile` (line 856)
- `src/farmbench/engine/manure-storage.ts#COMPOST_FINISHED_SHARE` (102 = 0.55),
  `#COMPOST_TURNS_REQUIRED` (100 = 3), `#COMPOST_CURE_DAYS` (101 = 60)
- `src/farmbench/engine/manure-storage.ts#dominantManureSpecies` (506),
  `#removeManureFromPool`, `#drawManureFromStorage`, `#turnCompost` (~932)
- `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` (555)
- `src/farmbench/tools/registry/manure-storage.ts#manage_manure` `case 'pile'` (308)
- `src/farmbench/engine/flower-quality.ts#flowerBunchesToPounds` (used for mass
  conversion; not wired here)
- `lat.md/environmental-systems.md#Environmental systems#Manure storage and valorization`
- `lat.md/flowers.md#Ornamental flower enterprise#Cooler capacity and enterprise budget`

## What works

- `buildCompostPile` is live through `manage_manure action=pile` and correctly draws
  herd manure/storage mass.
- Finished compost mass is bounded to `floor(feedstockKg * 0.55)` and tracks `lostKg`;
  it is not created from nothing.
- `turnCompost` requires the 3-turn / 60-day cure path.

## What is broken / missing

- There is no flower-cull feedstock source. `feedstockSpeciesId` is always
  `dominantManureSpecies(state)` (herd-only, default `beef_cow_calf`).
- The `manage_manure` input schema rejects a `lotId` / `feedstockSpeciesId`, so an agent
  cannot pass a cull flower lot even if the engine could use it.
- No catalog record connects `cut_flowers` cull output to compost feedstock.

## Fix

Extend `buildCompostPile` with a cull-flower branch that resolves and debits a
`cut_flowers` lot (convert bunches via `flowerBunchesToPounds`), records a flower
feedstock species, and respects the same `COMPOST_FINISHED_SHARE` bound. Expose it via
`manage_manure` or a dedicated `compost_flower_cull` action and add the catalog record.
