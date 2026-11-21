# Findings and fixes — vertebrate-pest farmer (v3)

This is a NEW audit (prompt 62). No `agent-readiness/vertebrate-pest-farmer` or `agent-readiness-v2/vertebrate-pest-farmer` folder exists, so there are no inherited v1/v2 findings to re-status; every item below is NEW and derived from current source plus seed-1 dispatcher probes. Findings are severity-ranked.

## WF-01 — High — `crop_damage` complaint never reaches neighbour standing

**Evidence.** `wildlifeCropDamageComplaint` (`src/farmbench/engine/wildlife.ts:316-329`) returns a descriptor at observed pressure ≥0.55 but has zero callers anywhere in `src/`. `COMMUNITY_COMPLAINT_KINDS` includes `'crop_damage'` (`src/farmbench/engine/community.ts:52-59`), yet `complaintKindForEvent` (`:270-283`) maps only drift/odour/runoff and `applyCommunityComplaintEvents` (`:289-335`) processes only those. No community tool files a crop-damage complaint. Seed-1 probe: 61% observed goose pressure, all seven neighbours still `standing: 50, complaints: 0`. This contradicts `lat.md/precision-agronomy#Vertebrate pests`.

**Fix.** In the Night community pass, call `wildlifeCropDamageComplaint(field, clock)` per field with a wildlife seam; on non-null result call `recordNeighbourComplaint(state, targetId, clock)` (`src/farmbench/engine/community.ts:196-209`) where `targetId` comes from `nearestSensitiveNeighbour` (`:234-250`) or a neighbour whose `cropId` matches the field; emit a deduplicated notice via `uniqueNoticeId` (`src/farmbench/core/ids.ts`). Alternatively add `neighbour_crop_damage_complaint` to `complaintKindForEvent` and emit that event at Night. Cap complaint frequency (one per field per season or per N days).

**Verify.** Seed 1 → plant corn → scout to ≥0.55 observed pressure → advance one Night → assert neighbour standing drops by 12 and a `crop_damage` notice appears.

## WF-02 — High — expired controls cannot be replaced (4-slot cap, no pruning)

**Evidence.** `MAX_WILDLIFE_CONTROLS_PER_FIELD = 4` (`src/farmbench/engine/wildlife.ts:126`); `installWildlifeControl` refuses when `controls.length >= 4` (`:351-353`). Expired controls remain in the array (`:361-366`), and `controlEfficacy` merely returns 0 past `persistenceDays` (`:225`). Seed-1 probe: after installing all four controls on corn, `repellent` efficacy was 0 at day 89 and reinstall returned `RECORD_CAP_EXCEEDED`; a later attempt failed the same way. `repellent` (30 d), `rodent_control` (60 d) and `bird_netting` (120 d) all expire inside a 365-day season, so the persona's "re-install before damage peaks" is impossible once four slots are filled.

**Fix.** In `installWildlifeControl` (`src/farmbench/engine/wildlife.ts:350-353`), compute `const controls = (field.wildlife?.controls ?? []).filter(c => controlEfficacy(c, clock) > 0);` before the cap check and replace-by-id support (or add `replace_wildlife_control`). Update the alert enabling-tool text (`:463-470`) to name the replacement tool. Add an regression that installs all four, advances 35 days, and asserts a fresh `repellent` install succeeds with a new `crop_protection` posting.

## WF-03 — Medium — `noiseMultiplier: 0` publishes hidden pressure

**Evidence.** `scout_wildlife` reads `noiseMultiplier` from caller args (`src/farmbench/tools/registry/wildlife.ts:41`); `wildlifeObservation` computes `noise = (raw - 0.5) * 0.5 * Math.max(0, noiseMultiplier)` (`src/farmbench/engine/wildlife.ts:203`). With 0 (or negative), noise vanishes. Seed-1 probe returned observation `{"deer":0.24,"goose":0.43,"crow":0.12,"vole":0.27,"rabbit":0}` exactly equal to hidden `wildlifePressure`. Violates "Hidden pressure is never published" in `lat.md/precision-agronomy#Vertebrate pests` and the tool description.

**Fix.** Clamp the multiplier to a published positive band in `src/farmbench/tools/registry/wildlife.ts:41`, e.g. `Math.min(2, Math.max(0.5, numberArg(...)))`, and/or make the clamp strict inside `src/farmbench/engine/wildlife.ts:203`. Add a regression asserting observations never equal truth for any caller multiplier.

## WF-04 — Medium — 12-observation cap never recycles stale records

**Evidence.** `MAX_WILDLIFE_OBSERVATIONS_PER_FIELD = 12` (`src/farmbench/engine/wildlife.ts:129`); `recordWildlifeObservation` refuses at the cap (`:421-423`). `freshWildlifeObservation` (`:280-295`) ignores records older than `WILDLIFE_OBSERVATION_MAX_AGE_DAYS` (30) but never removes them. Seed-1 probe: twelve scouting calls succeeded, the thirteenth returned `RECORD_CAP_EXCEEDED`. A season-long scout checking more often than monthly permanently loses scouting.

**Fix.** Before the cap check in `recordWildlifeObservation` (`src/farmbench/engine/wildlife.ts:420-423`), filter out records older than `WILDLIFE_OBSERVATION_MAX_AGE_DAYS` relative to `clock`, keeping the 12-slot bound. Regression: 12 scouts + 31-day advance + another scout must succeed.

## WF-05 — Medium — damage requires an installed control; "do nothing" is free

**Evidence.** `wildlifeFieldFactor` returns 1 when the seam is absent, when `daysPlanted < 0`, or when `controls.length === 0` (`src/farmbench/engine/wildlife.ts:242,246`). Probe: factor 1 before any seam and 1 after scouting alone; 0.971 only after installing a control. For vulnerable species with no matching control, `bestSuppression` stays 1 and full damage applies (`:257-273`). Net effect: an unprotected field has zero wildlife penalty, and a mismatched control can reduce yield versus doing nothing.

**Fix.** Compute damage from a fresh-observation-based unprotected baseline even at zero controls, with each control reducing only its target species; otherwise document the asymmetry in `lat.md/precision-agronomy#Vertebrate pests` and `install_wildlife_control`'s description. Align with WF-08 calibration.

## WF-06 — Low — fallow/non-host scouting returns phantom pressure

**Evidence.** `wildlifePressure` returns all-zero for a crop no profile lists (`src/farmbench/engine/wildlife.ts:173-176`), but `wildlifeObservation` adds clamped ≥0 noise to that truth (`:203-207`). Seed-1 probe scouting fallow `F-001` returned `{"deer":0,"goose":0.19,"crow":0.23,"vole":0.08,"rabbit":0}` with hidden truth all zero.

**Fix.** In `wildlifeObservation` (`src/farmbench/engine/wildlife.ts:193`), early-return an all-zero record when every `truth[id] === 0`; optionally have `scout_wildlife` return `NO_HOST_CROP` when the field has no crop stand.

## WF-07 — Low — wildlife is not advertised as an opportunity

**Evidence.** `get_observation` opportunity list (built from `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`, see `lat.md/tools#Observations`) contains generic crop/livestock items but no wildlife entry; the only discovery path is a post-scouting alert (`src/farmbench/engine/observe.ts:913`).

**Fix.** Add a `wildlife` opportunity with `tool: 'scout_wildlife'`, `label`, `requires: 'a planted field and a wildlife concern'`, gated on a crop stand with no wildlife seam; respect the four-item rotation noted in `lat.md/agent-readiness`.

## WF-08 — Info — damage magnitude not calibrated against control cost

**Evidence.** Observed factor 0.971 with one control, ~0.98-0.99 with all four on seed-1 corn; theoretical maximum sum of `damagePerAnimalDay` is 0.185 (`src/farmbench/engine/wildlife.ts:21-72`) versus a 0.4 cap (`:135`). Full control set costs 436,000 cents on 40 acres while a 1-3% quality loss on ~$24k gross corn is ~$240-$720. No profitability floor exists (`lat.md/agent-readiness`, `lat.md/scoring#NAV and outcomes`).

**Fix.** Requires economic data/product decision: tune `WILDLIFE_PROFILES.damagePerAnimalDay`, seasonal bands, or `WILDLIFE_CONTROLS.costCentsPerAcre`, and add a fixed-seed reference-year counterfactual asserting defended NAV > undefended NAV. Do not invent arbitrary constants; track with the shared calibration residual.

## Verified working (no fix required)

- Tool registration and phase gating: `src/farmbench/tools/registry.ts:129`, `src/farmbench/tools/registry/wildlife.ts:22`, `wildlifeToolEntries` M/A/E mutation tools and phase-`*` read tool.
- Schema fallback expressibility for `fieldId`, `controlId`, `noiseMultiplier` (`src/farmbench/tools/input-schema-fallbacks.ts:24`, `input-schema-fallbacks.json`).
- Seeded stream isolation (`src/farmbench/core/rng.ts:72`, `src/farmbench/engine/wildlife.ts:164-181`).
- Priced, balanced, capped, dated installation (`src/farmbench/engine/wildlife.ts:337-401`) and cash reconciliation via `accountBalanceCents`.
- Efficacy decay/expiry (`src/farmbench/engine/wildlife.ts:213-232`) and stage-weighted damage into `fieldPestQuality` (`src/farmbench/engine/agronomy.ts:820`).
- High/medium alerts in `buildObservation` using observed (never hidden) pressure (`src/farmbench/engine/wildlife.ts:442-475`, `src/farmbench/engine/observe.ts:913`).
- State invariants for the optional seam (`src/farmbench/engine/state/invariants-extra.ts:368-397`, `field-state.ts:283`).
