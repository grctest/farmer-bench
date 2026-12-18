# Stage 4 — Live damage path

**Verdict: Partial.** The damage multiplier reaches persisted field quality and harvested lot quality, but the status surface leaks hidden pressure and the seasonal/vulnerable mismatch can report damage pressure when damage cannot occur.

## Evidence matrix

| Material claim | Evidence class | Source symbol | Gate result |
|---|---|---|---|
| `wildlifeFieldFactor` returns exactly 1 when the `WildlifeFieldState` seam is absent | source-verified | `wildlife.ts#wildlifeFieldFactor` lines 510–512 (`wildlife === undefined || daysPlanted < 0 → 1`) | Pass |
| Present seam applies seeded pressure × per-animal-day damage, reduced by active control efficacy, capped at 0.18 | source-verified | `wildlifeFieldFactor` lines 513–529 (`damage += speciesPressure × damagePerAnimalDay × remaining`; `min(0.18, damage)`; rounded 3 dp) | Pass |
| Suppression is target-only and non-stacking | source-verified | `wildlife.ts#wildlifeDamageRemainingForSpecies` lines 410–429 (`remaining = min(remaining, 1−efficacy)` over targeting controls) | Pass |
| Feeds `agronomy.ts#fieldPestQuality` as optional trailing factor | source-verified | `agronomy.ts` import line 164; call line 1742; `fieldPestQuality` parameter `wildlifeFactor = 1` (line 1034) and `withWildlife` fold (lines 1062–1063, 1086–1087, 1101–1102) | Pass |
| `fieldPestQuality` validates the factor 0..1 | source-verified | `agronomy.ts` lines 1050–1056 (`RangeError` outside 0..1) | Pass |
| Damage reaches persisted field yield/quality, not only a scouting note | source-verified | `pestQuality: pestQ` folded by `advanceFieldCrop` into cumulative field/crop quality (`agronomy.ts#advanceFieldCrop` call lines 1996–2056); harvest derives biological yield from potential × cumulative quality (per `lat.md/crops.md#Yield and harvest`) | Pass |
| Observation noise never publishes hidden truth | source-verified | `wildlifeObservation` is noisy; `observe-alerts.ts#wildlifeObservation` uses `observedWildlifePressureStatus` (null when stale) | **Defect CRW-01/02** at the status tool: hidden `wildlifePressure` is used for `fieldDamageFactor` and stale recommendations |
| Damage window aligns with the observed pressure | source-verified | band 101–299 vs vulnerable 40–260 | **Defect CRW-03** for days 261–299 |

## Complete trace

- **Public tool/action:** `get_wildlife_status` publishes `fieldDamageFactor`; `scout_wildlife` creates the seam that arms damage.
- **Exact schema:** `get_wildlife_status` is a generated read schema with `fieldId`/`field_id`; `scout_wildlife` as stage 2. No dry-run wrapping (field_work is in `DRY_RUN_DOMAINS` per docs, but the wildlife entries declare no `dry_run` reading; see note below).
- **Registration and availability predicate:** phase `M/A/E` for scout/install, `'*'` for status; single registration; no `available` gate (source-verified).
- **Handler:** `wildlifeFieldFactor` has no direct tool handler; it is called from `agronomy.ts#createAgronomySystem` line 1742 and from `tools/registry/wildlife.ts#get_wildlife_status` line 219.
- **Engine mutation:** agronomy folds `pestQ` into cumulative crop quality each tick; that persisted quality is read by harvest completion to price the lot. No wildlife value is written to a lot by the tool layer.
- **Scheduler/Night caller:** agronomy per-tick system (four phases/day); Night settlement reads the accumulated quality at harvest completion, not at the wildlife tool call.
- **Persisted state and invariants:** `field.cropQuality` cumulative product; no wildlife-specific invariant in `state/invariants.ts` (no matches); `fieldDamageFactor` is bounded by `MAX_WILDLIFE_DAMAGE_SHARE` so `fieldPestQuality`'s 0..1 guard is never tripped by this path.
- **Observation/alert:** `observe-alerts.ts` field `wildlifeObservation` is explicitly `basis:'advisory-projection'`, `settlementInput:false` (lines 3965–3966); hidden damage is not re-derived there.
- **Ledger/NAV settlement:** damage reduces lot quantity/quality value at harvest; the scouting/install ledger entries are separate (stages 2, 5). NAV scoring has no wildlife-specific bucket (`scoring.ts` has no `wildlife` matches) — damage reaches NAV only through inventory/lot value.
- **Exact source symbol:** `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor`, `#wildlifeDamageRemainingForSpecies`, `#wildlifeVulnerableOnDay`; `src/farmbench/engine/agronomy.ts#fieldPestQuality`, `#createAgronomySystem`.

## Dry-run note

Per `lat.md/tool-domains.md#Tool domains#Dry run`, `field_work` is one of the eleven dry-run domains, so `TOOL_REGISTRY` wraps these entries with `dry_run` in their schema. The wildlife handlers never read `dry_run`; `unsupportedToolArgs` tolerates it explicitly (`tool-validation.ts` line 150 skips `dry_run`). This is a generic framework behaviour, not a crow-specific defect; not re-probed at runtime.

## Findings

- **CRW-01 (High)** — stale hidden-pressure fallback also feeds `fieldDamageFactor` and install payback. **CRW-02 (Medium)** — exact factor publication. **CRW-03 (Medium)** — pressure outside vulnerable window. See `findings-and-fixes.md`.
