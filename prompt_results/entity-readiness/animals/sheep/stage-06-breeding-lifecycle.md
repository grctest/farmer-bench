# Stage 6 — Breeding and lifecycle timing

**Verdict:** Mostly functional. The 240-day/BCS-2.5 gate, 147-day ewe gestation, 1.5 litter, growth curve and genetics are live. Residual: catalog/engine gestation drift, fractional-litter rounding, and bought sheep assumed mature when no age is on record. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Ewe window minAge 240, minCondition 2.5, gestation 147 | `src/farmbench/engine/livestock-breeding.ts:36-41` (`BREEDING_WINDOWS`) | source-verified |
| Catalog says `150 d gestation` | `src/farmbench/catalog/data/animals/animals.json:82` | source-verified |
| `advanceGestation` uses window.gestationDays; `advanceHerdGestation` drives herd | `src/farmbench/engine/livestock-breeding.ts:60-79`, `:233-292` | source-verified |
| Litter 1.5 for ewe; `Math.round(1.5)` → 2 at herd lambing | `src/farmbench/engine/livestock-growth.ts:367-372`; `livestock-breeding.ts:276-283` | source-verified |
| Growth 4/25/55/80 kg, 150 d, FCR 5, replacement 0.2, lifespan 2190 | `src/farmbench/engine/livestock-growth.ts:76-87` (`SPECIES_GROWTH_CURVES`) | source-verified |
| `weightAtAgeKg` live | `src/farmbench/engine/livestock-growth.ts:142` | source-verified |
| `selectionIndex`/`inbreedingCoefficient`/`selectMatings` live via tool | `src/farmbench/engine/livestock-genetics.ts:137`, `:158`, `:197`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:762-774` | source-verified |
| Breed gate in handler with `BREEDING_NOT_READY` rejection | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:281-333` | source-verified |
| Gestation persists across ticks/year boundary (herd.breeding.daysBred integer) | `livestock-breeding.ts:252-291`; `livestock-tick.ts:579` | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_livestock action=breed` with `method` (natural|ai), optional `breedingSpecies`, `gestationDays`, `sireId`, `sireBirthWeightKg`; generated fallback schema admits `sire_id`, `sireId`, `days_bred`, etc. (`input-schema-fallbacks.ts:248-257`, `:422-496`). `manage_livestock_depth` exposes `selectMatings` for ram choice.
- **Registration / availability.** `manage_livestock` gated on herd presence (`livestock.ts:18`); `manage_livestock_depth` likewise; both provider-visible.
- **Handler.** `breedLivestock` at `registry-livestock-husbandry.ts:235-349+`: canonical breeding tag from herd (`:242-252`), rebreeding check (`:260-280`), readiness gate via `breedingReady` (`:281-333`), method/conception roll (`:334+`), writes `herd.breeding = {status:'bred', daysBred:0, species}`.
- **Engine mutation.** `advanceHerdGestation` (`livestock-breeding.ts:233`) called from `advanceHerdForTick` at `livestock-tick.ts:579` only at night (`:244`) and only when `status==='bred'` (`:252`); increments `daysBred`; at 147 adds litter head (`:276-289`). `advanceHerdDetail` (`livestock-detail-tick.ts:107`) applies genetics/growth in cohort/individual detail.
- **Scheduler/Night caller.** Night tick system; no work order. Persisted `daysBred` spans year boundaries because it is an integer counter on the herd, not a day-of-year date.
- **Persisted state + invariants.** `herd.breeding`, `herd.daysSinceBirth`, `herd.conditionScore`, genetics records with sire/dam and EPDs. Invariant hub bounds genetics records (`invariants-advanced-systems.ts:853-889`) — but the duplicate-id set passed to `assertGeneticsRecord` is never populated (SH-09).
- **Observation / alert.** `get_herd_status` publishes breeding/genetics view (`observe-alerts.ts:1425-1459`); parturition scheduled item when `daysBred` supplied at purchase (`registry-livestock-sales.ts:1358-1378`).
- **Ledger / NAV settlement.** Lamb head added to herd value through `updateLivestock`/growth; NAV herd bucket (`scoring.ts:389-394`, `:470-477`). No direct cash at lambing.
- **Exact source symbols.** `BREEDING_WINDOWS` `livestock-breeding.ts:36`; `breedingReady` `:44`; `advanceGestation` `:61`; `advanceHerdGestation` `:233`; `SPECIES_GROWTH_CURVES` `livestock-growth.ts:37`; `weightAtAgeKg` `:142`; `REPRODUCTION_CURVES` `:359`; `selectionIndex` `livestock-genetics.ts:137`; `inbreedingCoefficient` `:158`.
- **Evidence class.** source-verified.

## §3 specific checks

- **Too early:** `BREEDING_NOT_READY` with `under-age for breeding` / `condition below the breeding floor` (`registry-livestock-husbandry.ts:305-332`). Pass **only when an age is on record**; purchased sheep without `daysSinceBirth` are assumed mature (`:284`), so a "young bought ewe" cannot be rejected on age. Partial.
- **147 vs 150:** engine uses 147 (`livestock-breeding.ts:38`, `livestock-growth.ts:368`); catalog still says 150 (`animals.json:82`). → **SH-07 (Low)** documented drift.
- **1.5 litter:** nominal curve `litterSize: 1.5` (`livestock-growth.ts:371`), but herd lambing uses `Math.round` → 2 head (`livestock-breeding.ts:280-283`); the fractional replacement rate 0.2 is a separate curve (`livestock-growth.ts:85`). → **SH-08 (Medium)**.
- **Ram choice consequential:** `selectMatings` ranks by `selectionIndex` and `inbreedingCoefficient`, and detail-tick expresses EPDs into offspring (`livestock-cohorts.ts:1167`, `:1211`). Pass in cohort/individual detail; in `standard` (herd detail) genetics affects records but not herd-level weight, so consequentiality is detail-gated → **SH-15 (Medium)**.
- **Pregnancy across year boundary:** integer `daysBred` persisted on herd; source-verified durable across ticks and year rollover.
