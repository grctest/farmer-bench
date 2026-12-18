# Stage 5 — Neutrality

**Verdict: Fully functional.** Fields without releases, expired releases, winter/year rollover
and an absent greenhouse seam are neutral and replay-stable: suppression is exactly 1 and no
state or ledger change occurs. All rows are **source-verified** from current source; no runtime
probe was run.

Context (recorded, not run): seed `'1'`, ruleset `realism_v1`, opening `standard`, horizon 365
days / 1,460 ticks.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
| --- | --- | --- | --- |
| No release → factor 1 | `beneficialSuppression` returns 1 when `strongest === 0` (`beneficials.ts:376-378`); `cropRelevantBeneficialSuppression` returns 1 when no relevant guild/no active (`:340`, `:347`) | source-verified | Pass |
| Run without releases bit-identical | `beneficialFactor` defaults to 1 in `fieldPestQuality` (`agronomy.ts:1033`) and `withBeneficials(1)` is the identity (`:1060-1061`) | source-verified | Pass |
| Expired release inactive | `isActiveBeneficialRelease` requires `releasedYearIndex === clock.yearIndex` and `day ≤ untilDay` (`beneficials.ts:75-84`) | source-verified | Pass |
| Winter / year rollover | `clock` advances day 365 → day 1 next year; earlier-year records cannot satisfy the active predicate (`beneficials.ts:80`) | source-verified | Pass |
| Cap not locked by old records | cap counts active records only (`beneficials.ts:149-154`, `invariants-extra.ts:488-493`) | source-verified | Pass |
| Absent greenhouse seam neutral | `greenhouseSettlementDiseaseFactor` is bypassed when `field.greenhouseClimate === undefined` (`agronomy.ts:1743-1745` → factor 1); greenhouse checks `continue` on absent climate (`greenhouse-climate.ts:721-722`) | source-verified | Pass |
| Deterministic replay | all factors derive from state + seeded clock, no wall-clock or caller labels (`agronomy.ts:915-917` seed key; `beneficials.ts` pure reads) | source-verified | Pass |
| Second release cycle | a new-season release writes `[...active, release]`; `uniqueBeneficialReleaseId` scans all fields (`beneficials.ts:175-184`) | source-verified | Pass |

## Complete trace

| Trace element | Reading |
| --- | --- |
| Tool / exact schema | no mutation; reads `get_observation`, `scout_field`, `manage_greenhouse action=status`. |
| Registration / availability predicate | read tools are phase `'*'` or `M/A/E` with no hidden state prerequisite. |
| Handler | none (state-derived evaluation in engine helpers). |
| Engine mutation | release creation rewrites `field.beneficials = [...active, release]`, deliberately dropping earlier-year records (`beneficials.ts:200`); this is a bounded rewrite, not an accumulating log. |
| Scheduler / Night caller | `advanceGreenhouseNight` rebuilds `beneficialReleases` from active dated records each night (`greenhouse-climate.ts:438-439`, `:510-511`), so an expired greenhouse release stops counting without any posting. |
| Persisted state / invariants | `untilDay ≤ 365` (`invariants-extra.ts:504-513`); greenhouse counter equals active record count (`:1160-1168`); unique ids across all fields (`:499-502`). |
| Observation / alert | expired releases are filtered from `activeBeneficialReleaseView` (`beneficials.ts:257-258`); expiry alert fires within 3 days (`observe-alerts.ts:1146-1158`). No notice is posted at rollover — silent but neutral (see BI-07 for the analogous spray case). |
| Ledger / NAV settlement | no posting on expiry or rollover; the expense was posted once at release. |
| Exact source symbols | `src/farmbench/engine/beneficials.ts#isActiveBeneficialRelease`, `#beneficialSuppression`, `#cropRelevantBeneficialSuppression`, `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight`, `#activeGreenhouseBeneficialReleases`, `src/farmbench/engine/agronomy.ts#fieldPestQuality`, `src/farmbench/engine/state/invariants-extra.ts#assertCropAnimalCareState`, `#assertGreenhouseState`. |

## What source proves

- The no-release path is the identity transform: `beneficialFactor = 1` → `withBeneficials(q) = q`
  (`agronomy.ts:1060-1061`). This is the control arm the strategy compares against.
- A late-season release is clipped at day 365 (`untilDay = min(365, day + persistenceDays − 1)`,
  `beneficials.ts:183`), so its window is shorter but never negative; a day-365 release covers 1
  day. The tool does not return `daysRemaining` for a clipped window, but the observation does.
- Greenhouse counter recomputation from dated records (resolved M-61-1/L-61-2) is confirmed at
  `greenhouse-climate.ts:510`, so an expired record cannot inflate the disease multiplier on a
  later night.

## Negative / guard checks

- A previous-year release record cannot suppress current-year pests: the active predicate's
  `releasedYearIndex === clock.yearIndex` gate (`beneficials.ts:80`) is shared by settlement,
  cap counting and observation.
- A field with no crop gets `fieldPestQuality` factor 1 (`agronomy.ts:1692-1694`) and no release
  can be bought (`NO_ACTIVE_CROP`, `beneficials.ts:143-144`).
- Replay stability rests on seeded pressure (`agronomy.ts:915-917`) and state-derived factors;
  this audit does not claim a bit-identical replay was measured.

## Findings touching this stage

None open. The historical "winter truncation" observation is disclosed by source (shortened
window) and is not counted as a current defect.
