# Stage 4 — Live damage path

**Verdict: Partially functional.** Damage genuinely reaches persisted stand quality and the lot; however `get_wildlife_status` publishes an exact hidden-pressure-derived `fieldDamageFactor` (RAB-02, High).

## Evidence matrix

| Gate | Claim | Exact symbol / source | Class | Verdict |
|---|---|---|---|---|
| Exposed | `wildlifeFieldFactor` is the damage authority | `wildlife.ts#wildlifeFieldFactor` (500–530) | source-verified | pass |
| Reachable | Absent seam or unplanted field ⇒ exactly 1 | `wildlifeFieldFactor` lines 510–512 (`wildlife === undefined || daysPlanted < 0 → 1`) | source-verified | pass |
| Executed | Seeded pressure × 0.035 × remaining, capped 0.18, rounded 3 dp | lines 515–529; `wildlifeDamageRemainingForSpecies` (410–429), `controlEfficacy` (271–291) | source-verified | pass |
| Executed | Strict mode requires an active control | lines 513–514, 525 (`requireControl && remaining >= 1 → continue`) | source-verified | pass |
| Effective | Feeds `fieldPestQuality` as optional trailing factor | `agronomy.ts#fieldPestQuality` wildlifeFactor param (1034), `withWildlife` (1062–1063), applied in both branches (1086–1088, 1101–1107) | source-verified | pass |
| Effective | Call site passes it on the live agronomy tick | `agronomy.ts:1742` `wildlifeFieldFactor(field, context.completedClock, seed)` | source-verified | pass |
| Settled | Reaches persisted stand telemetry, daily quality, cumulative quality and the lot | `agronomy.ts:2033` `pestQuality: pestQ` → `phenology.ts:781–827` (`dailyQuality`, `cumulativeQuality`) → `crop-valuation.ts:55` and `crop-completion-harvest.ts:678` | source-verified (path) | pass |
| Observable | Observation noise path never publishes hidden truth | `wildlifeObservation` (231–269); `observe-alerts.ts:3959–3968` publishes fresh noisy reading, `settlementInput:false` | source-verified | pass |
| Observable | **Status tool publishes exact hidden-derived damage factor** | `tools/registry/wildlife.ts:219` `fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed)` | source-verified | **fail — RAB-02** |

## Source-derived damage detail (not runtime-probed)

- For rabbit at pressure `p` on day `d ∈ [1,90]` with a planted stand, one tick's damage = `p × 0.035 × remaining` (before the 0.18 aggregate cap across all species). `remaining` = best active targeting control's `1 − efficacy` (min over controls, `wildlifeDamageRemainingForSpecies` 415–428). At install `repellent` efficacy 0.38 ⇒ remaining 0.62; at day 30 efficacy 0.11 ⇒ remaining 0.89; after ~day 42 efficacy 0 ⇒ remaining 1.
- The 0.18 cap is **per call** (`Math.min(MAX_WILDLIFE_DAMAGE_SHARE, damage)`, line 528), not a seasonal bound: the nightly `fieldPestQuality` factor compounds into `dailyQuality` and `cumulativeQuality`, so a sustained season can exceed 18% cumulative loss. This is a design caveat, not a code defect; it is the reason the payback proxy in stage 3 is also imprecise.
- With no control and a seam present, standard mode still applies the floor-gated damage (`requireControl` false unless `strictDamageGate`); scouting alone therefore activates real damage, as the tool description discloses.

## Complete trace

- **Public tool/action + schema:** `get_wildlife_status` (`field_work`, `*`, read-only) `data.fieldDamageFactor` is a number 0–1; schema generated from common keys; `scout_wildlife` description states "Scouting activates the wildlife damage model for this field".
- **Registration/availability:** order 91.3, read-only, all phases; no state prerequisite.
- **Handler:** status computes `wildlifeFieldFactor(field, state.clock, seed)` (tool 219).
- **Engine mutation:** the damage factor is applied in `createAgronomySystem`'s per-field tick (`agronomy.ts:1691–1755`), stored via `withStandTelemetry` (2081), and folded at Night by `phenology.ts#advanceStand` → `dailyQualityProduct` (781–827).
- **Scheduler/Night caller:** agronomy system runs inside `runTick` (`tick.ts#runTick`, 83–119), which advances the clock, runs all systems, asserts summary invariants and (default) `assertStateInvariants`. No separate wildlife Night system exists; damage is derived from persisted seam + clock each tick.
- **Persisted state + invariants:** `cropStand.dailyQuality`, `cumulativeQuality`, `biologicalYieldPerAcre`, `qualityHistory`; `assertStateInvariants` validates field/stand bounds; quality values are clamped 0–1 in `dailyQualityProduct` (`phenology.ts:840–844`).
- **Observation/alert:** `observe-alerts.ts:3931–3969` (advisory, `settlementInput:false`), `observe-views.ts:5041–5045` (alerts advisory).
- **Ledger/NAV settlement:** damage reduces `biologicalYield`/grade and therefore lot value; the sale outlet uses the engine quote (`crops.md` "Engine-authoritative settlement", `markets.ts#spotQuoteForLot`), so a caller cannot relabel a damaged lot to recover value. Scoring reads NAV via `scoring.ts#computeNav` (1032).
- **Exact source symbols:** `wildlifeFieldFactor`, `wildlifeDamageRemainingForSpecies`, `controlEfficacy`, `fieldPestQuality`, `withStandTelemetry`, `dailyQualityProduct`, `advanceStand`, `crop-valuation.ts#biologicalYield`, `observe-alerts.ts` wildlife observation slice.

## Findings

- **RAB-02 (High)** — exact `fieldDamageFactor` published; hidden pressure also used for status/install recommendations on a stale sighting (see stage 6).

## Resolved since prior audit

- **Resolved (WLD-*-08):** an all-zero scout on an unseamed field returns unchanged state (`recordWildlifeObservation` 796–803; `scout_wildlife` 78–93). Verified — it neither creates the seam nor charges.
- The historical report's "damage reaches lot quality (path) / not re-probed" is upgraded to **source-verified path** by tracing `fieldPestQuality` → `pestQuality` telemetry → `dailyQuality`/`cumulativeQuality` → `biologicalYield`/lot. Runtime success is still **not re-probed**.
