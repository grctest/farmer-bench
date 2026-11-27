# Stage 10 — Byproducts and manure

**Verdict:** Partially functional. The tick books ~1 kg/head/day onto `herd.manureKg`, and `apply_manure` consumes it with setback/winter gates. Residual: no single saleable-manure authority — the optional storage seam generates its own volume from calibrated per-head baselines, decoupled from the herd's accumulated kilograms. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Sheep 1 kg manure/head/day in catalog | `src/farmbench/catalog/data/animals/animals.json:87` | source-verified |
| Tick books `manureKgPerHead = daily_manure_kg_per_head / 4` | `src/farmbench/engine/livestock-tick.ts:1086-1089` | source-verified |
| `updateLivestock` accumulates `manureKg` | `src/farmbench/engine/livestock.ts:294`, `:316` | source-verified |
| `apply_manure` draws from `herd.manureKg`, enforces setback/winter/capacity | `src/farmbench/tools/registry/manure.ts:200-222`, `:224-237`, `:275+` | source-verified |
| Nutrient content from profile bands and units | `src/farmbench/engine/manure-application.ts:425-456`; `lat.md/environmental-systems.md:17` | source-verified + committed-artifact |
| Storage seam generates volume independently from `dailyManureKg` | `src/farmbench/engine/manure-storage.ts:288` (records), `lat.md/environmental-systems.md:39` (`dailyManureKg`) | source-verified + committed-artifact |
| Manure quantity invariant non-negative | `src/farmbench/engine/state/invariants-livestock.ts:269-272` | source-verified |

## Full trace

- **Public tool / exact schema.** `apply_manure` (`registry/manure.ts:647`) with `herdId`, `fieldId`, `manureKg`/`manure_kg`, `acres`, `applicationMethod`, setback flags; `manage_manure` storage group (`registry/manure-storage.ts`) with register/haul/compost actions; `graze_cover_crop` consumes herd manure for intercropping (`engine/intercropping.ts:330`).
- **Registration / availability.** `apply_manure` registered once in `registry/manure.ts`; storage group in `registry/manure-storage.ts`; gated on relevant domains.
- **Handler.** `apply_manure` validates amount against `herd.manureKg` (`:200-222`), acres against field (`:224-237`), method (`:239-254`), setback/winter flags (`:256+`), then posts application records with nutrient math (`manure-application.ts:calculateManureNutrients`).
- **Engine mutation.** `advanceHerdForTick` passes `manureKgPerHead` to `updateLivestock` (`livestock-tick.ts:1086-1089`); `updateLivestock` adds `head × perHead` to `herd.manureKg` (`livestock.ts:294`). Application debits `herd.manureKg` and credits field nutrients.
- **Scheduler/Night caller.** Manure generation is part of the night tick. `advanceManureStorageNight` draws down applications from compliance records and charges overflow (`lat.md/environmental-systems.md:39`); it operates on the storage seam, not directly on `herd.manureKg` — the two books are not reconciled here.
- **Persisted state + invariants.** `herd.manureKg`, `compliance.manureApplicationRecords`, `manureFacilities`, optional `extendedSystems.manureStorage`. `assertLivestock` checks non-negative `manureKg` (`invariants-livestock.ts:269`); manure invariants validate records (`state/manure-invariants.ts:50-51`).
- **Observation / alert.** manure storage alerts via `manureAlerts` (`lat.md/environmental-systems.md:39`); compliance due dates via `sweepMmpDeadlines` (`lat.md/compliance-trade.md:11`).
- **Ledger / NAV settlement.** Application/haul costs post through ledger helpers; no NAV bucket specific to `herd.manureKg` (it is a non-valued reserve). The storage seam values/hauls its own volume.
- **Exact source symbols.** `animals.json:87`; `advanceHerdForTick` `livestock-tick.ts:536`; `updateLivestock` `livestock.ts:175`/`:294`; `apply_manure` handler `registry/manure.ts:200+`; `calculateManureNutrients` `manure-application.ts`; `dailyManureKg` `manure-storage.ts`.
- **Evidence class.** source-verified + committed-artifact for design mapping.

## §3 specific checks

- **Accumulation into inventory or store via tick:** partially — accumulates on `herd.manureKg` (not inventory); the store seam has its own generator (SH-14, Medium).
- **Land-applied/sold with correct nutrient content:** `apply_manure` computes N/P/K from profile bands (`manure-application.ts:425-456`); storage `haulManure` prices export. Pass.
- **Setback/capacity rules:** `manureSetbackCheck`, winter bans, annual fees (`lat.md/environmental-systems.md:11`, `:17`); enforced in handler. Pass.
- **Paddock-rest deposition distinct from saleable store:** intercropping/grazing uses `herd.manureKg` (`intercropping.ts:330`) while storage uses its own records — distinct but duplicated rather than a single authority.
- **Quantity persists across phase boundary:** `herd.manureKg` is part of `FarmState`, survives `runTick` and snapshots; source-verified. Pass.
