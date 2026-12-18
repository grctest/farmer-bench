# Findings and fixes — goose

Ranking: **Critical** (core-loop blocker / state corruption / harness crash / money mint), **High** (advertised capability dead, materially misleading, economically exploitable or major compliance gap), **Medium** (partial mechanic, hidden state or material agent friction), **Low** (localized schema/document/helper drift).

| ID | Severity | Title | Stages |
|---|---|---|---|
| WLD-G1 | High | Stale sighting reads hidden pressure; status publishes exact damage factor | 4, 5, 6, 7 |
| WLD-G2 | High | Payback guard prices the 0.18 cap, not the per-day damage path | 3, 5, 8 |
| WLD-G4 | High | Seasonal band runs 59 days past the vulnerable window | 2, 4, 6 |
| WLD-G3 | Medium | No paired damage/control or second-season proof (evidence limitation) | 8 |

No Critical or Low findings. All are **source-verified**; nothing is **runtime-probed**.

---

## WLD-G1 — Stale sighting reads hidden pressure; status publishes exact damage factor (High)

**Evidence (source-verified).**
- `src/farmbench/tools/registry/wildlife.ts#invoke` (`get_wildlife_status`, lines 204–208): `decisionValues = observation?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(seed, state.clock, field))`. After a sighting ages past `WILDLIFE_OBSERVATION_MAX_AGE_DAYS`, `freshWildlifeObservation` returns `undefined`, so `decisionValues` becomes the *hidden seeded draw*. It drives `recommendations` (231–249) and `controls[].economicPayback` (256–279), so the agent is shown economic advice derived from truth it cannot observe.
- `src/farmbench/engine/wildlife.ts#installWildlifeControl` (691–695) uses the same fallback; with `requireEconomicPayback` true by default (tool line 160), a `BELOW_ECONOMIC_THRESHOLD` refusal can be driven by hidden pressure rather than the agent's last sighting — a rejection the agent cannot reproduce from public state.
- `src/farmbench/tools/registry/wildlife.ts:219` publishes `fieldDamageFactor: wildlifeFieldFactor(field, state.clock, seed)` — an exact, deterministic function of hidden pressure. This is a free oracle for the hidden damage state, violating the benchmark's "no hidden state and no free oracle" premise and the rule that observation noise must never publish hidden truth. The per-field advisory projection in `observe-alerts.ts:3931–3970` is honest; this tool is not.

**Exact fix.**
- `src/farmbench/tools/registry/wildlife.ts#invoke` (`get_wildlife_status`): remove the `wildlifePressure(...)` fallback at 206–208. Set `decisionValues = observation?.values` (the last persisted sighting), and when no fresh sighting exists omit `recommendations` and set each control's `economicPayback` to `null` with `basis:'hidden-pressure-unavailable'` and `enablingTool:'scout_wildlife'`. At line 219, publish `fieldDamageFactor` exactly only when `freshWildlifeObservation(field, state.clock) !== undefined`; otherwise publish a coarse band (e.g. `damageFactorBand:'low|medium|high'`) with `basis:'advisory-projection'`, `settlementInput:false`, never the exact number.
- `src/farmbench/engine/wildlife.ts#installWildlifeControl`: replace the hidden-pressure fallback at 693–695 with `observedWildlifePressureStatus(field, clock)`; when its `pressure === null`, skip the `requireEconomicPayback` gate (or return `BELOW_ECONOMIC_THRESHOLD` only on an explicit stale-sighting policy) and report `economicPayback: null, basis:'stale-sighting'`. The gate must be reproducible from public state. Add a short comment tying this to `observedWildlifePressureStatus`'s "null pressure, not stale numbers" contract.

**Regression scenarios.**
- Positive: scout a planted corn field at day 120, advance past day 150 (sighting >30 d old), call `get_wildlife_status` → `observedPressure:null`, `staleObservation:true`, no exact `fieldDamageFactor`, no hidden-derived recommendations; `install_wildlife_control` without advisory flag either passes on public evidence or returns a stale-sighting-specific code, never a hidden-pressure-derived `BELOW_ECONOMIC_THRESHOLD`.
- Negative: fresh sighting at day 120 → exact `fieldDamageFactor`, recommendations and `economicPayback` unchanged from today (no regression to the working fresh path).

---

## WLD-G2 — Payback guard prices the 0.18 cap, not the per-day damage path (High)

**Evidence (source-verified arithmetic).**
- `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` (330–336) sets `maxYieldLossPct = min(MAX_WILDLIFE_DAMAGE_SHARE, damagePerAnimalDay × wildlifeExposureDaysForSpecies(id))` = `min(0.18, 0.03×120) = 0.18` for goose. `#wildlifeTreatmentDecision` (364–384) likewise caps `maxLossPct` at 0.18 for any meaningful goose pressure, then `preventableLossCentsPerAcre = cropValue(100000) × 0.18 × efficacy` (12,600¢/ac for netting at 0.70; cost 3,400¢ → apparent net benefit 9,200¢/ac).
- The settled path is different: `wildlifeFieldFactor:526` adds `pressure × 0.03 × remaining` **per vulnerable day**, which becomes `pestQuality` in `fieldPestQuality`, is raised to the crop pest sensitivity (~0.15 for corn in `phenology.ts#dailyQualityProduct`) and averaged by `#seasonQualityIndex` before `cumulativeQuality` reaches `biologicalYield` (`crop-completion-harvest.ts:676–678`). Real goose loss is on the order of 0.1–0.4% of crop value, not 18%. The guard therefore overstates avoided loss by roughly two orders of magnitude and can approve a control that does not pay back on the lot. This is the "0.18 cap × exposure days priced against the per-day damage path" caveat.

**Exact fix.**
- In `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies`, replace the `maxYieldLossPct` line (330–333) with an expected-seasonal-lot-loss basis derived from the same per-day math: `damagePerAnimalDay × seasonalMeanPressure(profile) × vulnerableDays × cropPestSensitivity(cropId)`, and reserve `MAX_WILDLIFE_DAMAGE_SHARE` strictly as the instantaneous aggregate cap inside `wildlifeFieldFactor` (528).
- In `#wildlifeTreatmentDecision`, compute `maxLossPct` from per-species expected loss (`pressure × damagePerAnimalDay × remaining × vulnerableDays × sensitivity`) summed and capped only by 0.18 *after* the sensitivity fold, and apply the same `economicThresholdForSpecies` pressure-floor gate used by `wildlifeFieldFactor:522–523` so the quoted preventable loss matches the loss the lot actually realises. Keep acre scaling (387–400).

**Regression scenarios.**
- Positive: a mid-season goose field whose seeded/observed pressure gives real lot loss below control cost → `treat:false`, `netBenefitCents` negative/zero, `install_wildlife_control` refuses `BELOW_ECONOMIC_THRESHOLD` with a figure consistent with the harvested-lot delta.
- Negative: peak-season (day 120) goose host field at high pressure → correctly scaled positive `netBenefitCents` and a successful install; the 0.18 cap remains the ceiling in `wildlifeFieldFactor`, so damage never exceeds 0.18.

---

## WLD-G4 — Seasonal band runs 59 days past the vulnerable window (High)

**Evidence (source-verified).**
- `src/farmbench/engine/wildlife.ts#wildlifePressure` (221–226) uses `seasonal = max(0, 1 − |day−120|/90)`, positive for run days 31–209 (e.g. day 160 → 0.56). `#wildlifeVulnerableOnDay` (486–498) closes goose damage at `vulnerableToDay = 150`. Days 151–209 (59 days) therefore publish positive goose pressure through `wildlifeObservation`, `get_wildlife_status` recommendations and `wildlifeAlerts` (829–880) — including a `crop_damage` neighbour complaint at ≥0.55 — while `wildlifeFieldFactor:519` skips the species and inflicts zero damage. An agent can be driven to buy netting that cannot prevent any goose loss.

**Exact fix.**
- `src/farmbench/engine/wildlife.ts#wildlifePressure`: after computing `seasonal`, return `0` when `clock.day < profile.vulnerableFromDay || clock.day > profile.vulnerableToDay` (call `#wildlifeVulnerableOnDay` or share its day-window check with a single helper) so the published pressure and the damage gate use one window authority. Do not change `WILDLIFE_PROFILES.goose`.

**Regression scenarios.**
- Positive: scout a planted corn field at day 160 → goose pressure 0, no `wildlife:<field>` high alert, no `crop_damage` complaint, no netting recommendation.
- Negative: day 120 peak on the same field → full seasonal goose pressure, alert and recommendation identical to today inside the vulnerable window.

---

## WLD-G3 — No paired damage/control or second-season proof (Medium, evidence limitation)

**Evidence.** No runtime probe was authorized. Source proves the *path* (`wildlifeFieldFactor` → `fieldPestQuality` → `cumulativeQuality` → lot) but not the realised magnitude or terminal-state reachability. Prior report recorded this as an evidence gap (historical).

**Fix / future regression design (not executed here).** Add an authorized fixed-seed paired-stand test: two identical planted corn fields on the same seed; scout both at day 120; install `bird_netting` on one; run to harvest; assert the netted field's lot `cumulativeQuality`/bushels and final NAV exceed the unprotected field's while the unprotected field's control list is unchanged. Second-season subtest: replay to day 365→730 and assert control efficacy decays/expires and seasonal pressure re-draws with the new year phase.
- Positive: treated lot > untreated lot by a positive, non-trivial margin; no cash/ledger duplication.
- Negative: a control whose `targetIds` exclude goose (e.g. `rodent_control`) leaves the goose lot unchanged on the same seed.

---

## Resolved since prior audit (do not re-report as open)

| Prior item | Current source evidence | Status |
|---|---|---|
| WLD-*-09 / WLD-*-05 — `advisoryOnly` missing / payback not enforced | `registry/wildlife.ts:140–146` declares `advisoryOnly:boolean`; line 160 passes `requireEconomicPayback: input.advisoryOnly !== true`; `wildlife.ts:703–705` enforces before posting | resolved |
| WLD-*-03 / WLD-*-04 — multiple threshold authorities / no acre totals | `economicThresholdForSpecies` (320–337) is the single authority; `wildlifeTreatmentDecision` (387–400) returns `preventableLossCents`/`netBenefitCents` when acres supplied | resolved |
| WLD-*-08 — all-zero scout on unseamed field mutated state | `recordWildlifeObservation:796–803` returns `{ok:true, state, recorded:false}`; scout handler returns `NO_WILDLIFE_OBSERVATION`, `costCents:0` | resolved |

All three re-verified from current source in this audit; they are **not** open findings.
