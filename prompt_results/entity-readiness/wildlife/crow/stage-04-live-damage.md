# 4. Live damage path

## Verdict

**Partially functional** — the damage path is live and reaches persisted yield, but its magnitude is ~50× smaller than the economics assume and the status read exposes the exact hidden factor.

## Evidence matrix

| Claim | Finding | Source | Evidence class |
|---|---|---|---|
| Seam-absent factor | `if (wildlife === undefined || daysPlanted < 0) return 1;` | `wildlife.ts:595–601` | source-verified |
| Vulnerability gate | `wildlifeVulnerableOnDay` = planted ∧ day ∈ [40, 260] | `wildlife.ts:577–588` | source-verified |
| Damage formula | `damage += pressure × damagePerAnimalDay × remaining` | `wildlife.ts:607–617` | source-verified |
| Cap | `min(MAX_WILDLIFE_DAMAGE_SHARE = 0.18, damage)` | `wildlife.ts:618` | source-verified |
| Factor rounding | `round((1 − capped) × 1000) / 1000` | `wildlife.ts:619` | source-verified |
| Control suppression | `wildlifeDamageRemainingForSpecies` (min over targeted active controls of `1 − efficacy`) | `wildlife.ts:501–526` | source-verified |
| Agronomy call | 14th argument of `fieldPestQuality` (whole-field at `agronomy.ts:1700`, zones at `2198`) | source-verified |
| Quality factor applied | `withWildlife(q) = clamp(q × wildlifeFactor)` | `agronomy.ts:1005–1012` | source-verified |
| Factor validation | `RangeError` if non-finite or outside 0..1 | `agronomy.ts:998–1006` | source-verified |
| Reaches yield | `pestQuality` → `cropQuality.pestQuality` (`agronomy.ts:1989`, zones `2274`) → `qualityHistory` → `seasonQualityIndex` → `cumulativeQuality` (`phenology.ts:867`) → `biologicalYieldPerAcre` (`phenology.ts:861`, harvest `crop-completion-harvest.ts:742`) | source-verified |
| Daily exponent | `dailyQualityProduct` raises each category to its crop sensitivity (corn pest 0.15, soybean 0.22) | `phenology.ts:882–916`, `CROP_STRESS_WEIGHTS` | source-verified |
| Hidden truth from observations | damage reads `wildlifePressure`, never the observation record | `wildlife.ts:604` | source-verified |
| Exact factor published | `get_wildlife_status` and the alert projection return `fieldDamageFactor` / `fieldFactor` | `registry/wildlife.ts:219`, `observe-alerts.ts:4586` | source-verified defect |

## Trace

- **Exposed**: `get_wildlife_status` returns `fieldDamageFactor`; `wildlifeFieldFactor` is internal to agronomy and observation.
- **Reachable**: only when a seam exists (created by `scout_wildlife` or an advisory `install_wildlife_control`) and a stand is planted (`daysPlantedFor ≥ 0`).
- **Executed**: called from the agronomy system on every phase tick (`runTick` → `agronomy` → `fieldPestQuality`), for the whole field and per zone.
- **Effective**: `pestQuality` enters `cropQuality`; `cumulativeQuality` is recomputed at Night close; harvest prices `biologicalYieldPerAcre = yieldPotential × cumulativeQuality`. Damage is persisted, not just a note.
- **Observable**: per-species `damageRemaining`, `vulnerableToday`, threshold and `fieldFactor` are projected on the field observation.
- **Settled**: yield reduction flows into the harvested lot quantity at harvest; no separate ledger line.
- **Repeatable**: recomputed from the same seed and day every tick (idempotent).

## Findings

- **WLD-CROW-01 (High)**: magnitude mismatch between the cap-based threshold and the per-day damage that actually reaches yield.
- **WLD-CROW-02 (Medium)**: the exact seeded factor is published (no noise), and status falls back to hidden pressure when the sighting is stale.
- **WLD-CROW-05 (Medium)**: sunflower bird damage bypasses this path entirely.
