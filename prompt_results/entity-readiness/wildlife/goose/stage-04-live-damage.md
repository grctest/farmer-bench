# Stage 4 — Live damage path

**Verdict: partially functional.** The damage genuinely reaches persisted field yield/lot quality (the core purpose of this audit), but two defects remain: hidden-pressure publication on a stale sighting (WLD-G1) and the seasonal overhang (WLD-G4).

Evidence basis: **source-verified path**; the magnitude at runtime is **not re-probed**.

## Complete trace

| Trace item | Exact source detail | Class |
|---|---|---|
| Public action | `scout_wildlife` creates the seam; `get_wildlife_status` reports the resulting `fieldDamageFactor`; `get_observation` publishes per-field `wildlifeObservation` | source-verified |
| Registration | `wildlifeToolEntries` orders 91.1/91.3; `TOOL_REGISTRY` spread at `registry.ts:155` | source-verified |
| Handler | `scout_wildlife` → `recordWildlifeObservation` creates `field.wildlife` seam (`registry/wildlife.ts:60–93`); `install_wildlife_control` also creates it | source-verified |
| Engine mutation (damage) | `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` (504–530): returns `1` when `field.wildlife === undefined` or `daysPlanted < 0`; else for each vulnerable species with `pressure >= economicThresholdForSpecies(id)`, adds `pressure × profile.damagePerAnimalDay × wildlifeDamageRemainingForSpecies`, capped at `MAX_WILDLIFE_DAMAGE_SHARE = 0.18`, returns `round((1−capped)*1000)/1000` | source-verified |
| Control suppression | `#wildlifeDamageRemainingForSpecies` (410–429): best single active control only, `remaining = 1 − controlEfficacy`; `#controlEfficacy` (272–291) decays by `habituationPerDay` and expires past `persistenceDays` | source-verified |
| Scheduler/Night caller | `src/farmbench/engine/agronomy.ts:1691–1755` passes `wildlifeFieldFactor(field, context.completedClock, seed)` as the 13th arg of `fieldPestQuality`; `runTick` (`tick.ts:83–120`) runs agronomy in canonical order with `completedClock` | source-verified |
| Trailing factor | `src/farmbench/engine/agronomy.ts#fieldPestQuality` (1021–1108): `withWildlife(q) = q * wildlifeFactor`, applied in both sprayed and unsprayed branches (1086–1088, 1101–1107) — optional trailing factor, neutral at 1 | source-verified |
| Persisted state | `pestQuality: pestQ` passed to `advanceFieldCrop` (`agronomy.ts:2033`); `phenology.ts#dailyQualityProduct` (831–869) folds pest quality into daily quality with crop sensitivity; `#seasonQualityIndex` (1027–1060) averages categories and writes `cumulativeQuality` (816) | source-verified |
| Lot settlement | `src/farmbench/engine/crop-completion-harvest.ts:676–678` computes `biologicalYield(stand.cumulativeQuality, …)` → harvested lot. **Damage reaches the lot.** | source-verified (path) |
| Observation | `buildObservation` per-field `wildlifeObservation` (`observe-alerts.ts:3931–3970`) publishes noisy pressure, age, confidence, stale flag, `basis:'advisory-projection'`, `settlementInput:false`, `enablingTool:'get_wildlife_status'` | source-verified |
| Exact-factor leak | `registry/wildlife.ts:219` publishes exact `fieldDamageFactor` derived from hidden pressure; stale sighting falls back to hidden `wildlifePressure` for recommendations (204–208) | source-verified — WLD-G1 |
| Ledger/NAV | Damage is a quality/yield effect on the lot; no direct ledger write; cash/NAV move only when the lot sells through the normal sale path | source-verified |

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `wildlifeFieldFactor` single helper; no duplicate damage path | source-verified | pass |
| Reachable | Seam created by scout/install; absent seam returns exactly 1 | source-verified | pass |
| Executed | Live call in agronomy tick with completed clock and run seed | source-verified | pass |
| Effective | Damage changes `pestQuality` → `cumulativeQuality` → `biologicalYield` → lot | source-verified (path) | pass |
| Observable/recoverable | Noisy advisory projection; **but** exact factor + hidden fallback leak truth on stale sighting | source-verified | partial — WLD-G1 |
| Settled/durable | Seam and quality persist across tick; invariants run each tick (`tick.ts:109–118`) | source-verified | pass |
| Repeatable/economical | Seeded and replayable; economic magnitude not runtime-proven | source-verified / not re-probed | partial |

**Bottom line:** the specific failure this prompt exists to expose — a damage figure that never reaches the lot — is **not present**. Goose damage does reach the lot. The open problems are observational hygiene and economic sizing, not a dead damage path.
