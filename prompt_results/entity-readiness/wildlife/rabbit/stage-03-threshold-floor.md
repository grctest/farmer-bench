# Stage 3 — Economic threshold floor

**Verdict: Partially functional.** The floor is live and does suppress below-threshold damage/purchases, but it is priced from the 0.18 aggregate cap rather than the 0.035/animal-day damage path (RAB-01, High).

## Evidence matrix

| Gate | Claim | Exact symbol / source | Class | Verdict |
|---|---|---|---|---|
| Exposed | Single authority `economicThresholdForSpecies` | `wildlife.ts#economicThresholdForSpecies` (318–337) | source-verified | pass |
| Exposed | `economicThresholdPressure` = cost / (value × max loss × efficacy) | `src/farmbench/engine/pests.ts#economicThresholdPressure` (1124–1159), clamped 0–1 | source-verified | pass |
| Reachable | Rabbit resolves to cheapest targeting control (`repellent`) | `wildlife.ts#cheapestControlForSpecies` (463–480), `WILDLIFE_CONTROLS.repellent` | source-verified | pass |
| Executed | Damage path skips species below the floor | `wildlife.ts#wildlifeFieldFactor` lines 522–523 (`if (speciesPressure < pressureFloor) continue`) | source-verified | pass |
| Effective | Below-threshold install is refused by default before cash moves | `installWildlifeControl` (703–705) via `wildlifeTreatmentDecision.treat` (389) | source-verified | pass |
| Observable | Threshold published in observation and status | `observe.ts:650` (`economicThresholdForSpecies(profile.id)`); tool lines 231–249, 257–278 | source-verified | pass |
| Settled | Acre-scaled totals reported | `wildlifeTreatmentDecision` lines 387–400 (`preventableLossCents`, `netBenefitCents`) | source-verified | pass |
| Effective | **Floor mispriced** vs live per-day damage | `economicThresholdForSpecies` uses `maxLossPct = min(0.18, 0.035×90)=0.18` (330–333) vs `wildlifeFieldFactor` per-day `0.035×pressure×remaining` (526) | source-verified (arithmetic) | **fail — RAB-01** |

## Source-derived arithmetic (not runtime-probed)

- `wildlifeExposureDaysForSpecies('rabbit') = min(120, 90−0) = 90` (`wildlife.ts#wildlifeExposureDaysForSpecies`, 309–316).
- `maxLossPct = min(0.18, 0.035 × 90 = 3.15) = 0.18` — the cap binds.
- Published rabbit threshold with `repellent` (900¢/ac, efficacy 0.38): `900 / (100,000 × 0.18 × 0.38) = 900 / 6,840 ≈ 0.132` (rounded 3 dp by line 390).
- Live damage path for one day at pressure `p`: `p × 0.035 × remaining`; at install efficacy 0.38 the remaining factor is 0.62, so avoided loss per acre ≈ `100,000 × p × 0.035 × 0.38 = 1,330p` cents. A **single-day** break-even is `900 / 1,330 ≈ 0.677`, roughly 5× the published floor. A full-season install avoids more than one day's loss, but the published `netBenefitCentsPerAcre` (6,840¢ at p=1) is not the damage the engine actually prevents on any single day, and the floor therefore over-recommends treatment at the margin.
- `treat = effectivePressure ≥ economicThreshold && netBenefitCentsPerAcre > 0` (`wildlifeTreatmentDecision`, 389): a below-threshold rabbit reading cannot silently command a purchase; with `advisoryOnly !== true` the install handler enforces it (`tool` line 160, `installWildlifeControl` 703–705).

## Complete trace

- **Public tool/action + schema:** `install_wildlife_control` hand-written schema `schemaWithExtraArgs('install_wildlife_control','field_work',{advisoryOnly:{type:'boolean'}})` (tool 140–146) — generated keys + `advisoryOnly` + `dry_run`, `additionalProperties:false`; `get_wildlife_status` advertises `economicThreshold` and `netBenefitCents*` in `data`.
- **Registration/availability:** single entry (order 91.2), M/A/E, no state prerequisite; `advisoryOnly` defaults to payback-enforced because the handler tests `input['advisoryOnly'] !== true`.
- **Handler:** `install_wildlife_control` → `wildlifeTreatmentDecision` (tool 154–176); status → same helper (tool 231–278).
- **Engine mutation:** none until install commits the control and ledger; the threshold itself is a pure read.
- **Scheduler/Night caller:** none for the threshold; `wildlifeFieldFactor` applies the floor on every agronomy tick, and Night settlement persists the resulting quality.
- **Persisted state + invariants:** threshold is derived, never persisted; controls verified by `invariants-extra.ts:575–583`.
- **Observation/alert:** `observe.ts:629–656` publishes species `economicThreshold` and the 100,000¢/ac basis; alerts label pressure advisory (`observe-views.ts:5041–5045`).
- **Ledger/NAV settlement:** refusal (`BELOW_ECONOMIC_THRESHOLD`) happens before `postLedgerEntry`, so cash is untouched on a rejected below-threshold call.
- **Exact source symbols:** `economicThresholdPressure`, `economicThresholdForSpecies`, `wildlifeTreatmentDecision`, `targetObservedPressure`, `wildlifeExposureDaysForSpecies`, `wildlifeFieldFactor`, `WILDLIFE_CROP_VALUE_CENTS_PER_ACRE`.

## Findings

- **RAB-01 (High)** — 0.18 cap used as the season-loss proxy; published floor/net-benefit do not reconcile with the per-day damage path.

## Resolved since prior audit

- **Resolved (WLD-*-03/04, do not re-report):** `economicThresholdForSpecies` is now the single authority and `wildlifeTreatmentDecision` reports acre-scaled `preventableLossCents`/`netBenefitCents` (`wildlife.ts:318–400`). Verified in current source.
- **Resolved (WLD-*-09/05, do not re-report):** `install_wildlife_control` declares `advisoryOnly` and passes `requireEconomicPayback: input['advisoryOnly'] !== true` by default (`tools/registry/wildlife.ts:140–163`). Verified.
- The earlier "WLD-R2 payback guard prices the cap (Low)" is re-derived here and escalated to **RAB-01 (High)** because the guard drives a default-on cash decision and materially misstates payback.
