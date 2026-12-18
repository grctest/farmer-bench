# Stage 3 — Economic threshold floor (`deer`)

**Verdict: Fully functional** (source-verified). Prior WLD-*-03/04 are resolved; see `findings-and-fixes.md`.

## Evidence matrix

| Gate | Evidence (exact source symbol) | Class | Verdict |
|---|---|---|---|
| Exposed | `wildlife.ts#economicThresholdForSpecies(speciesId, control?, cropValueCentsPerAcre?)`, `wildlife.ts#wildlifeTreatmentDecision(...)`, `pests.ts#economicThresholdPressure` | source-verified | pass |
| Reachable | `economicThresholdForSpecies` delegates to the single authority `pests.ts#economicThresholdPressure` (`wildlife.ts:328-336`); default control = `cheapestControlForSpecies` (`wildlife.ts:463-480`) | source-verified | pass |
| Executed | `pests.ts:1152-1160` — `preventable = cropValue × maxYieldLossPct × efficacy`; threshold `= clamp(cost / preventable, 0, 1)` | source-verified | pass |
| Effective | `wildlifeTreatmentDecision.treat = effectivePressure ≥ economicThreshold && netBenefitCentsPerAcre > 0` (`wildlife.ts:389`); payback enforcement in the tool is on by default (`registry/wildlife.ts:160`) | source-verified | pass |
| Observable | Threshold, preventable loss and net benefit are returned in tool data (`registry/wildlife.ts:172-173` and `wildlife.ts:748-763` (engine result data)), top-level observation `wildlife.species[].economicThreshold` (`observe.ts:641-651`), and status `recommendations` (`registry/wildlife.ts:231-249`) | source-verified | pass |
| Settled | A below-threshold `deer` observation cannot silently command a purchase: `installWildlifeControl` returns `BELOW_ECONOMIC_THRESHOLD` before any ledger post when `requireEconomicPayback === true` (`wildlife.ts:703-705`); the public tool sets that flag unless `advisoryOnly` is true | source-verified | pass |

## Complete trace

- **Public tool/action & schema:** `install_wildlife_control` (`registry/wildlife.ts:131-179`, order 91.2) declares `advisoryOnly: boolean` in its closed provider schema via `schemaWithExtraArgs` (`schema-extras.ts#schemaWithExtraArgs`); `get_wildlife_status` returns per-control `economicThreshold`/`netBenefitCentsPerAcre` and (with a fresh sighting) a `recommendations` array. No `enforcePayback` schema key is honoured by the handler — see WLD-DEER-03.
- **Registration & availability predicate:** `registry.ts:155` single spread; duplicate throw `registry.ts:908-917`; phase `M/A/E`, `field_work`, provider-visible, no opening-state prerequisite; dry-run wrapped.
- **Handler:** `registry/wildlife.ts:154-163` calls `installWildlifeControl(..., { requireEconomicPayback: input['advisoryOnly'] !== true, seed })`; the status handler builds decisions at `registry/wildlife.ts:231-265`.
- **Engine mutation:** threshold math is pure. The only state effect is the guarded purchase in `installWildlifeControl` (stage 5). `wildlifeFieldFactor` also applies the floor: `if (speciesPressure < pressureFloor) continue` (`wildlife.ts:522-523`) uses `economicThresholdForSpecies(id)` with the cheapest targeting control.
- **Scheduler/Night caller:** none; both tools are synchronous M/A/E actions; the floor is re-derived per tick inside the agronomy pass.
- **Persisted state & invariants:** decisions are not persisted; they are projections over current observations/controls and code constants. Bounds come from `state/invariants-extra.ts:566-595`.
- **Observation/alert:** `wildlife.ts#wildlifeAlerts` supplies the enabling tool `install_wildlife_control` when pressure is high and no active control exists (`wildlife.ts:857-866`).
- **Ledger/NAV settlement:** no posting below threshold; above threshold, control cost posts as debit `crop_protection` / credit `cash` (`wildlife.ts:715-727`).

Source arithmetic for deer: threshold `0.132` with the cheapest control (repellent), `0.370` with `deer_fence` (derivation in `verification.md`). The floor is live in both the purchase gate and the damage path; a below-threshold observation cannot silently buy a fence. No defect recorded at this stage (the accuracy of the *benefit* figure is WLD-DEER-02, reported at stage 5).
