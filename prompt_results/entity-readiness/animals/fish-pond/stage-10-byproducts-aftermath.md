# Stage 10 — Byproducts and pond aftermath

**Stage verdict: Not functional.** Harvest strips the biological fields from the pond and leaves the original capital structure, but there is no persisted mud/residue stock, no nutrient credit, no disposal posting, no mass-balance check, and no pond-ID uniqueness invariant.

## Evidence matrix

| Gate | Status | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Fail | No tool for pond residue, mud, nutrient credit or pond removal | grep of `src/farmbench/tools` finds no fish residue/disposal action |
| Reachable | Fail | No handler or state seam to reach | `FishPondState` has no residue field (`animal-enterprises.ts:148-163`) |
| Executed | Fail | Harvest removes stocked fields but does not record what left the pond | `animal-enterprises.ts:647-674` |
| Effective | Fail | Feed/fingerling inputs are not reconciled against harvested fish, mortality and residues | `:525-537`, `:607-619` |
| Observable & recoverable | Fail | No residue stock, notice or status field | `fishPondStatus:254-272` |
| Settled & durable | Partial | The pond structure remains a NAV asset at full capital basis even after harvest | `animal-enterprises.ts:481-491`; `scoring.ts:465,259-281` |
| Repeatable & economical | Fail | No aftermath path; pond-ID uniqueness is only at write time, not in the invariant hub | `uniqueNoticeId` at `:456`; `invariants-extra.ts:164-178` |

## Full trace

- **Public tool / exact schema.** No fish-byproduct tool exists. Generic `apply_manure`/`sell_structure` tools operate on other seams; neither is called by the pond handlers.
- **Registration / availability predicate.** N/A (no entries).
- **Handler.** `animal-enterprises.ts#harvestFishPond:647-674` destructures away `fingerlings`, `growthDays`, `healthPct`, `survivalPct`, `lastCareYearIndex`, `lastCareDay`, `waterLPerAcreToday` and returns the rest of the pond. The structure created at build (`structures` entry `:481-491`) is **not** removed or revalued; no aftermath record is written.
- **Engine mutation.** Only the pond field strip and fish lot mint occur. There is no residue inventory lot, no nutrient credit, and no ledger posting for pond aftermath.
- **Scheduler / Night caller.** `advanceAquacultureNight` (`systems.ts:114-124`) skips ponds with `fingerlings===undefined` (`:358`), so a harvested pond is inert at Night forever; it still carries a full-value structure in NAV.
- **Persisted state + invariants.** `AquacultureState` holds only `ponds` (`animal-enterprises.ts:165-168`). `assertExpansionState` (`invariants-extra.ts:164-178`) checks count ≤20, finite positive acres and non-negative fingerlings, but **not** duplicate pond IDs, per-acre fingerling cap, health/survival bounds, or mass balance. `uniqueNoticeId` (`:456`) deduplicates at build time only.
- **Observation / alert.** No aftermath view; `observe-views.ts:2343-2355` still reports the harvested pond with `fingerlings:0` and `harvestReady:false`.
- **Ledger / NAV settlement.** Build capital remains in `structures` at `resaleValueCents=capitalCents`, `condition=100` (`animal-enterprises.ts:481-490`), counted at full basis by `scoring.ts#structureNavBasisCents:259-265` and the structures bucket `:465`. There is no disposal or nutrient posting to offset it, so a harvested pond with no residual value still scores as a live 400,000¢/acre asset.
- **Exact source symbols / evidence class.** `source-verified`: `animal-enterprises.ts#harvestFishPond:647-674`, `#buildFishPond:481-491`, `#FishPondState:148-163`; `invariants-extra.ts:164-178`; `scoring.ts:259-281,465`; `observe-views.ts:2343-2355`. `committed-artifact`: `lat.md/environmental-systems.md#Manure application` documents setback/once-only organic-byproduct rules, which are not applied to ponds. `runtime-probed: none`.

## Mass-balance statement (source-derived)

Inputs: `fingerlings × (200+100)¢` cash and `acres × 400,000¢` capital (`:447,525-526`). Outputs: integer `fish` lb lot (`:609-645`), a survival percentage that never becomes removed stock (`:375-378`), and an untouched structure. There is no equation in code that reconciles stocked fingerlings = harvested survivors + integer mortalities + residues, so `assertStateInvariants` cannot catch a negative or duplicated pond stock beyond the generic inventory checks.

## Stage-specific findings

- **FP-10 (Medium)** — add a persisted residue/nutrient (or explicit safe-exclusion) path, retire/revalue the pond structure at harvest, and extend `assertExpansionState` with unique pond IDs and a per-acre cap assertion.
