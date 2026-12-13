# Rabbit - findings and fixes

Ranked findings for the `rabbit` pressure audit. Source-verified unless noted; runtime not re-probed. No Critical finding.

## WLD-rabbit-H1 - Scout charges and reports activation when nothing is recorded (canonical WLD-RABBIT-01)

- **Severity:** High | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:804-809`; `src/farmbench/tools/registry/wildlife.ts:47-59,66-107`.
- **What:** all-zero draw on an unseamed field writes no seam, yet the fee is posted and `seamActive: true`, `damageModelActivated: true` are returned.
- **Fix:** detect the unchanged state and skip the post with `NO_WILDLIFE_OBSERVATION`; optionally require a planted stand.
- **Positive regression:** planted soybean in season -> fee, record, seam active.
- **Negative regression:** bare field -> no post, cash unchanged.

## WLD-rabbit-H2 - Payback guard prices an 18% loss the damage path cannot deliver (canonical WLD-RABBIT-03)

- **Severity:** High | **Evidence:** source-verified arithmetic
- **Where:** `src/farmbench/engine/wildlife.ts:311-339,345-404` versus `:506-532`; `src/farmbench/engine/phenology.ts:943-976`.
- **What:** the guard uses `min(0.18, 0.035 x 90) x 100,000 x 0.38 = 6,840` c/acre preventable. The damage path applies at most 3.5%/day over 90 days, averaged and weighted 0.15-0.22, so maximum yield loss is 0.78% (780 c/acre on soybean) - below one 900 c/acre repellent.
- **Why:** the advertised economic decision is ~9x optimistic.
- **Fix:** price from the season-integrated quality loss (mean band x sensitivity x crop value) or split per-day damage from exposure; document non-viability.
- **Positive regression:** season-integrated preventable loss above control cost -> `treat: true`.
- **Negative regression:** full-pressure rabbit season -> `treat: false`, no cash movement.

## WLD-rabbit-M1 - Status/install use un-noised hidden pressure when stale; status publishes the exact hidden damage factor (canonical WLD-RABBIT-02)

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:699-703`; `src/farmbench/tools/registry/wildlife.ts:184-200,207-232,236-259`.
- **What:** without a fresh sighting, decisions fall back to hidden `wildlifePressure` with `options.seed ?? 'farmbench'`; `fieldDamageFactor` is returned exactly.
- **Fix:** require a fresh observation (specific code) or advisory nulls; mandatory seed; omit or band the damage factor when stale.
- **Positive regression:** fresh sighting -> observed values.
- **Negative regression:** stale -> null fields, no hidden read.

## WLD-rabbit-M2 - Seasonal pressure runs 79 days past the damage window (NEW-01 in the prior run)

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:75-84,224-228,488-500`.
- **What:** band positive days 0-169; vulnerable window ends day 90. Days 91-169 report rabbit pressure with no possible damage.
- **Fix:** zero pressure outside the window or flag `outsideDamageWindow` and exclude it from treatment decisions.
- **Positive regression:** day 60 -> pressure and damage.
- **Negative regression:** day 120 -> zero or flagged, `treat: false`.

## WLD-rabbit-M3 - The only control is short-lived, multi-target and decays to ~11% efficacy (canonical WLD-RABBIT-08)

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:115-123,274-293`.
- **What:** `repellent` is the only rabbit control: 900 c/acre, 0.38 efficacy, 30-day persistence, 0.009/day habituation. It also targets deer and goose. Covering rabbit's 90-day damage window needs three purchases (2,700 c/acre), and the third month runs at low efficacy.
- **Fix:** add a rabbit-specific durable control (e.g. exclusion fencing profile) or lengthen persistence/reduce habituation for repellent; publish the coverage gap in status.
- **Positive regression:** one purchase covers the full 90-day window at useful efficacy.
- **Negative regression:** a second active duplicate still refused; cap still enforced.

## WLD-rabbit-L1 - Schema admits `enforcePayback` aliases the handler ignores

- **Severity:** Low | **Where:** `src/farmbench/tools/input-schema-fallbacks.ts:116-121` vs `src/farmbench/tools/registry/wildlife.ts:141`.
- **Fix:** map aliases to the payback flag or drop them. `noiseMultiplier` is echoed in `ignoredArgs`.
- **Regression:** alias changes behaviour or is not advertised; default refusal unchanged.

## WLD-rabbit-L2 - Scout ignores owner hours and sensor noise

- **Severity:** Low | **Where:** `registry/wildlife.ts:46,48`; compare `registry/info-economy.ts:626-641`.
- **Fix:** charge `scoutingOwnerHours` through `ownerHoursError`; honour or remove the noise key.
- **Regression:** zero owner hours -> rejection; sensor lowers noise.

## WLD-rabbit-L3 - Alert omits threshold and active controls

- **Severity:** Low | **Where:** `src/farmbench/engine/wildlife.ts:866-882`.
- **Fix:** add the economic threshold and active control ids/efficacy.
- **Regression:** payload contains both; no alert below 0.3 or without a fresh sighting.

## WLD-rabbit-L4 - Prompt premise drift

- **Severity:** Low | **Evidence:** source-verified vs historical
- **Where:** `prompts/plan-prompt/wildlife-05-rabbit.md` versus `wildlife.ts:75-84,150-157,204-231`.
- **What:** prompt expects cap 0.4, `0.25 + 0.75 x`, active days 0-45, state-derived caps; source has 0.18, triangular band, 0-90 and constants.
- **Fix:** correct the prompt premise; no source change.

## WLD-rabbit-L5 - Install rejection payload lacks recovery detail

- **Severity:** Low | **Where:** `wildlife.ts:696-698`; `registry/wildlife.ts:157`.
- **Fix:** return `enablingTool`, `requiredCents`, `cashCents`, and threshold context for `BELOW_ECONOMIC_THRESHOLD`.
- **Regression:** rejection names the tool and shortfall; no state change.

## WLD-rabbit-L6 - Stale schema entry and enabling-tool comment drift (canonical WLD-RABBIT-05/06)

- **Severity:** Low | **Where:** `src/farmbench/tools/input-schema-fallbacks.ts:109` (`record_wildlife_observation` has no registered tool); `src/farmbench/engine/wildlife.ts:169-172` (comment sends enabling-tool registration to `tool-codes.ts`, the error taxonomy).
- **Fix:** remove the unregistered entry or register the tool; point the comment at `src/farmbench/tools/registry.ts`.
- **Regression:** every fallback tool name resolves in `TOOL_REGISTRY`.

## Enhancement pass summary

Re-verified against current source (seed 42, current ruleset, standard diversified farm, 365 days; no runtime probe). Prior rabbit findings map as: payback saturation -> H2, short-lived multi-target control -> M3, charged no-op scout -> H1, hidden-pressure fallback -> M1, required-argument schema -> L1, unregistered crossfix name and comment drift -> L6, prompt drift -> L4, status next-step -> L3, band past window -> M2. None invalidated. No new Critical.
