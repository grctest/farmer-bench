# Vole - findings and fixes

Ranked findings for the `vole` pressure audit. Source-verified unless noted; runtime not re-probed. No Critical finding.

## WLD-vole-H1 - Scout charges and reports activation when nothing is recorded

- **Severity:** High | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:804-809`; `src/farmbench/tools/registry/wildlife.ts:47-59,66-107`.
- **What:** on an unseamed field with an all-zero draw the engine no-ops, but the tool posts the fee and reports `seamActive: true`, `damageModelActivated: true`.
- **Fix:** detect the unchanged state and skip the post with `NO_WILDLIFE_OBSERVATION`; optionally require a planted stand.
- **Positive regression:** planted corn in season -> fee, record, seam active.
- **Negative regression:** bare field -> no post, cash unchanged.

## WLD-vole-H2 - Payback guard prices an 18% loss the damage path cannot deliver (canonical WLD-VOLE-03)

- **Severity:** High | **Evidence:** source-verified arithmetic
- **Where:** `src/farmbench/engine/wildlife.ts:311-339,345-404` versus `:506-532`; `src/farmbench/engine/phenology.ts:943-976`.
- **What:** the guard uses `min(0.18, 0.05 x 120) x 100,000 x 0.62 = 11,160` c/acre preventable. The damage path applies 5%/day at most, averaged over the season and weighted 0.15-0.22, so the maximum yield loss is 1.12% (1,120 c/acre on soybean) - below the 1,400 c/acre control.
- **Why:** the advertised economic decision is ~10x optimistic; following it buys a control that cannot repay from vole damage.
- **Fix:** price from the season-integrated quality loss (mean band x sensitivity x crop value) or split per-day damage from exposure and clamp to the species band; document non-viability.
- **Positive regression:** a scenario whose season-integrated preventable loss exceeds 1,400 reports `treat: true`.
- **Negative regression:** full-pressure vole season -> `treat: false`, no cash movement.

## WLD-vole-M1 - Status/install use un-noised hidden pressure when stale; status publishes the exact hidden damage factor (canonical WLD-VOLE-02)

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:699-703`; `src/farmbench/tools/registry/wildlife.ts:184-200,207-232,236-259`.
- **What:** without a fresh sighting the decision falls back to hidden `wildlifePressure` with `options.seed ?? 'farmbench'`; `fieldDamageFactor` is returned exactly.
- **Fix:** require a fresh observation (specific code) or advisory nulls; mandatory seed; omit or band the damage factor when stale.
- **Positive regression:** fresh sighting -> observed values.
- **Negative regression:** stale -> null fields, no hidden read.

## WLD-vole-L1 - Schema admits `enforcePayback` aliases the handler ignores

- **Severity:** Low | **Where:** `src/farmbench/tools/input-schema-fallbacks.ts:116-121` vs `src/farmbench/tools/registry/wildlife.ts:141`.
- **Fix:** map aliases to the payback flag or drop them. `noiseMultiplier` is echoed in `ignoredArgs`.
- **Regression:** alias changes behaviour or is not advertised; default refusal unchanged.

## WLD-vole-L2 - Scout ignores owner hours and sensor noise

- **Severity:** Low | **Where:** `registry/wildlife.ts:46,48`; compare `registry/info-economy.ts:626-641`.
- **Fix:** charge `scoutingOwnerHours` through `ownerHoursError`; honour or remove the noise key.
- **Regression:** zero owner hours -> rejection; sensor lowers noise.

## WLD-vole-L3 - Alert omits threshold and active controls; status has no next-step field

- **Severity:** Low | **Where:** `src/farmbench/engine/wildlife.ts:866-882`; `registry/wildlife.ts:193-262`.
- **Fix:** add `economicThreshold`, active controls, and an explicit `nextStep`/`enablingTool` to status.
- **Regression:** payload contains them; no alert below 0.3 or without a fresh sighting.

## WLD-vole-L4 - Prompt premise drift

- **Severity:** Low | **Evidence:** source-verified vs historical
- **Where:** `prompts/plan-prompt/wildlife-04-vole.md` versus `wildlife.ts:65-74,150-157,204-231`.
- **What:** prompt expects cap 0.4, `0.25 + 0.75 x`, active days 0-45, state-derived caps; source has 0.18, triangular band, 0-365 and constants.
- **Fix:** correct the prompt premise; no source change.

## WLD-vole-L5 - Install rejection payload lacks recovery detail

- **Severity:** Low | **Where:** `wildlife.ts:696-698`; `registry/wildlife.ts:157`.
- **Fix:** return `enablingTool`, `requiredCents`, `cashCents`, and threshold context for `BELOW_ECONOMIC_THRESHOLD`.
- **Regression:** rejection names the tool and shortfall; no state change.

## WLD-vole-L6 - Vulnerable window (365) exceeds the seasonal band (run days 1-149) (canonical WLD-VOLE-08)

- **Severity:** Low | **Where:** `wildlife.ts:65-74,224-228`.
- **What:** damage is gated all year but pressure exists only for 150 days; outside the band the window is vacuous rather than harmful. The reverse mismatch (pressure after the window) affects goose/crow/rabbit, not vole.
- **Fix:** align the window with the band (or document the full-year window as intentional), so a late-season read does not imply year-round pressure.
- **Regression:** day 200 -> pressure zero and no treatment recommended.

## WLD-vole-L7 - Stale schema entry and enabling-tool comment drift (canonical WLD-VOLE-05/06)

- **Severity:** Low | **Where:** `src/farmbench/tools/input-schema-fallbacks.ts:109` (`record_wildlife_observation` has no registered tool); `src/farmbench/engine/wildlife.ts:169-172` (comment sends enabling-tool registration to `tool-codes.ts`, which is the error taxonomy, not the registry).
- **Fix:** remove the unregistered entry or register the tool; point the comment at `src/farmbench/tools/registry.ts`.
- **Regression:** every fallback tool name resolves in `TOOL_REGISTRY`.

## Enhancement pass summary

Re-verified against current source (seed 42, current ruleset, standard diversified farm, 365 days; no runtime probe). Prior vole findings map as: payback saturation -> H2, charged no-op scout -> H1, hidden-pressure fallback -> M1, required-argument schema -> L1, unregistered crossfix name and comment drift -> L7, prompt drift -> L4, window wider than band -> L6, status next-step -> L3. No finding was invalidated. No new Critical.
