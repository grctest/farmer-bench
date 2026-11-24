# Findings and fixes — vertebrate-pest farmer (v4)

All findings re-derived from current source; v1/v2 had no folder, v3 was the baseline. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed).** Status: `FIXED`, `still-open`, with residual noted.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| WF-01 | High | FIXED (residual) | Complaint chain live; agent must file. |
| WF-02 | High | FIXED | Expired controls pruned before cap. |
| WF-03 | Medium | FIXED | Noise clamped to a positive band. |
| WF-04 | Medium | FIXED | Stale observations pruned before cap. |
| WF-05 | Medium | FIXED | Damage independent of control presence. |
| WF-08 | Info | PARTIAL | Threshold gating + published payback; flags bidirectional; 2/3 profitable (seed 1 unprofitable). |
| WF-06 | Low | FIXED | Fallow scouting all-zero. |
| WF-07 | Low | still-open | No opportunity advertisement. |

---

## WF-01 (High) — FIXED (residual): crop-damage complaint is live

`wildlifeCropDamageComplaint` (`src/farmbench/engine/wildlife.ts:388-400`) is now called from `wildlifeAlerts` (`:568-577`), which emits a high-severity alert requiring `file_complaint`. `complaintKindForEvent` maps `crop_damage`/`neighbour_crop_damage_complaint` (`src/farmbench/engine/community.ts:354-371`), `COMMUNITY_COMPLAINT_KINDS` includes it (`:64`), and a `file_complaint` tool description names crop_damage (`src/farmbench/tools/registry/community.ts:478`). Residual: standing loss is agent-triggered, not automatic. **Fix (residual):** optionally auto-file a capped complaint in the Night community pass.

## WF-02 (High) — FIXED: expired controls can be replaced

`installWildlifeControl` now filters controls by `controlEfficacy(control, clock) > 0` before the cap check (`src/farmbench/engine/wildlife.ts:427-430`), so an expired `repellent`/`rodent_control` no longer blocks re-installation. FIXED.

## WF-03 (Medium) — FIXED: noise cannot be zeroed

`wildlifeObservation` clamps `noiseMultiplier` to `[0.5,2]` (`src/farmbench/engine/wildlife.ts:207-209`), and the tool clamps the caller arg the same way (`src/farmbench/tools/registry/wildlife.ts:42-45`). Hidden pressure is no longer published verbatim. FIXED.

## WF-04 (Medium) — FIXED: observations recycle

`recordWildlifeObservation` filters records older than `WILDLIFE_OBSERVATION_MAX_AGE_DAYS` before the 12-record cap check (`src/farmbench/engine/wildlife.ts:509-515`). FIXED.

## WF-05 (Medium) — FIXED: "do nothing" is no longer free

`wildlifeFieldFactor` now computes damage from seeded pressure whenever a wildlife seam exists, with a comment stating a control only suppresses existing loss (`src/farmbench/engine/wildlife.ts:296-302`). It reaches crop quality through `fieldPestQuality` (`src/farmbench/engine/agronomy.ts:875`). FIXED.

## WF-06 (Low) — FIXED: no phantom fallow pressure

`wildlifeObservation` early-returns an all-zero record when every hidden pressure value is zero (`src/farmbench/engine/wildlife.ts:198-200`), so scouting a non-host field no longer invents pressure from noise. FIXED.

## WF-07 (Low) — still-open: no opportunity advertisement

`visibleProfitOpportunities` (`src/farmbench/engine/profit-opportunities.ts`) has no wildlife entry; discovery relies on post-scouting alerts (`wildlifeAlerts` is wired into `src/farmbench/engine/observe-views.ts:1761`). **Fix:** add a `wildlife` opportunity with `tool:'scout_wildlife'` gated on a planted field with no seam, respecting the four-item rotation.

## WF-08 (Info) — PARTIAL: threshold gating landed; publication truthful, seed 1 unprofitable

New since the earlier v4 pass: `wildlifeFieldFactor` applies an economic `pressureFloor` per species before accruing damage (`src/farmbench/engine/wildlife.ts:313-329`), and `install_wildlife_control` publishes `economicThreshold`, `economicPayback` and `netBenefitCentsPerAcre` (`src/farmbench/tools/registry/wildlife.ts:181-183`). The calibration half remains: `docs/reference/scripted-year-baseline.json` reports seed 1 **−478,835¢ `profitable:false`**, seed 2 **+945,707¢ `true`**, seed 3 **+1,469,650¢ `true`** — 2/3 profitable. `scripts/check-reference-year.ts:13,40-55` verifies published flags bidirectionally (1 cent is only the flag threshold), so an honestly flagged unprofitable seed 1 is allowed; `lat.md/validity-evidence.md` records the same. No defended-vs-undefended NAV counterfactual was re-probed. **Fix:** tune damage/cost constants from external data and add a counterfactual regression; do not invent constants.

## Verified working (no fix)

- Tool registration and phase gating (`src/farmbench/tools/registry/wildlife.ts:22` region).
- Seeded `wildlife` RNG stream isolation (`src/farmbench/core/rng.ts` `RNG_STREAMS`; `src/farmbench/engine/wildlife.ts:162-181`).
- Priced, balanced, capped, dated installation (`wildlife.ts:433-489`).
- Efficacy decay/expiry (`:222-242`) and stage-weighted damage reaching `fieldPestQuality` (`agronomy.ts:875`).
- State invariants for the optional seam (`src/farmbench/engine/state/invariants-extra.ts:369-397`).

## v3 findings closed by applied fixes

WF-01 (residual), WF-02, WF-03, WF-04, WF-05, WF-06, WF-08 (threshold gating + published payback; publication half only PARTIAL, not FIXED). Retained still-open: WF-07 and the WF-01/WF-08 residuals.

## Follow-up re-verification after the later commit

Re-scanned every still-open finding against the landed change set. **WF-08 is partially improved, not closed:** economic-threshold damage gating (`src/farmbench/engine/wildlife.ts:313-329`) and published threshold/payback (`src/farmbench/tools/registry/wildlife.ts:181-183`) landed, but benchmark profitability remains 2/3 with seed 1 unprofitable. **No other finding was demonstrably closed:** no wildlife entry exists in `src/farmbench/engine/profit-opportunities.ts` (WF-07 open); the `crop_damage` standing effect still requires the agent to call `file_complaint` (`wildlife.ts:568-577`, WF-01 residual). New caveats: WF-08 is PARTIAL; WF-05's damage is now threshold-gated rather than applying at any pressure.
