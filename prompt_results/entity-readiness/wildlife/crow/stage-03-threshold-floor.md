# Stage 3 — Economic threshold floor

**Verdict: Pass.** A single authority computes the pressure floor; below-threshold pressure contributes no damage and, by default, cannot command a cash control purchase.

## Evidence matrix

| Material claim | Evidence class | Source symbol | Gate result |
|---|---|---|---|
| `economicThresholdPressure = cost / (crop value × max loss × efficacy)` | source-verified | `src/farmbench/engine/pests.ts#economicThresholdPressure` lines 1124–1161: `preventable = cropValue × maxYieldLossPct × efficacy`; returns `clamp(cost/preventable,0,1)`, `1` when preventable ≤ 0 | Pass |
| Single threshold authority for crow | source-verified | `wildlife.ts#economicThresholdForSpecies` (lines 320–337) calls `economicThresholdPressure` with `maxYieldLossPct = min(0.18, 0.025 × exposureDays)`; consumed by `wildlifeFieldFactor` (line 522), observation (`observe.ts#buildObservation` line 650) and status/recommendations (`tools/registry/wildlife.ts` lines 233–247) | Pass |
| Below-threshold pressure does not contribute damage | source-verified | `wildlifeFieldFactor` lines 522–523: `if (speciesPressure < pressureFloor) continue;` | Pass |
| Below-threshold observation does not silently command a control purchase | source-verified | `wildlifeTreatmentDecision.treat = effectivePressure >= economicThreshold && netBenefit > 0` (lines 388–390); `installWildlifeControl` refuses with `BELOW_ECONOMIC_THRESHOLD` when `requireEconomicPayback === true && !decision.treat` (lines 703–705); tool passes `true` by default (`tools/registry/wildlife.ts` line 160) | Pass for the default path; see CRW-01 for the stale hidden-pressure fallback and CRW-05 for the ignored `enforcePayback` alias |
| Acre-scaled totals are reported | source-verified | `wildlifeTreatmentDecision` lines 387–400; status tool lines 233–248, 256–278 | Pass |

## Worked value (source-derived arithmetic, fixed seed not re-probed)

Crow exposure days: `min(120, 260−40) = 120` (`wildlife.ts#wildlifeExposureDaysForSpecies`, lines 309–316). `damagePerAnimalDay × exposureDays = 0.025 × 120 = 3.0`, capped by `MAX_WILDLIFE_DAMAGE_SHARE = 0.18`. Cheapest crow-targeting control is `bird_netting` at 3,400¢/ac, efficacy 0.70. Therefore the crow threshold is `3,400 / (100,000 × 0.18 × 0.70) ≈ 0.270`. A below-threshold observation (e.g. 0.15) yields `treat = false`, so a default install is refused before cash moves.

## Complete trace

- **Public tool/action:** `install_wildlife_control` (enforced), `get_wildlife_status` (recommendations), `get_observation` (published `economicThreshold` per species).
- **Exact schema:** install uses `schemaWithExtraArgs` with `advisoryOnly` boolean (see CRW-05 for `enforcePayback` drift); status is a generated read schema; no `REQUIRED_TOOL_ARGS` entry for either.
- **Registration and availability predicate:** as stage 1 — single registration, phase `M/A/E` for install, `'*'` for status, no domain gate.
- **Handler:** `wildlifeTreatmentDecision` (lines 343–402) and `economicThresholdForSpecies` (lines 320–337).
- **Engine mutation:** threshold math is pure; the only mutation is the install ledger post gated by it.
- **Scheduler/Night caller:** none for the threshold; the damage floor is applied inside the per-tick agronomy call (stage 4).
- **Persisted state and invariants:** no threshold value is persisted; it is recomputed from published constants, so no caller can forge it. `economicThresholdPressure` rejects non-finite/negative inputs (lines 1130–1151).
- **Observation/alert:** `wildlife.species[].economicThreshold` (observe.ts line 650) and per-control recommendation thresholds (status tool line 243).
- **Ledger/NAV settlement:** a refused install posts no ledger entry (non-destructive); an accepted install debits `crop_protection`/credits `cash` (stage 5).
- **Exact source symbol:** `src/farmbench/engine/pests.ts#economicThresholdPressure`, `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies`, `#wildlifeExposureDaysForSpecies`, `#wildlifeTreatmentDecision`.

## Findings

- **CRW-07 (Low)** — the floor uses the 0.18 cap × exposure days rather than expected seasonal damage; for crow the cap saturates quickly so the practical effect is small, but the helper is not a true expected-loss threshold. See `findings-and-fixes.md`.
- **CRW-01 (High)** and **CRW-05 (Low)** touch the enforcement path but are graded at stages 5/7.
