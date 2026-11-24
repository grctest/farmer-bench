# Findings and fixes — beneficial-insects farmer (v4)

All findings re-derived from current source; v1/v2 had no folder, v3 was the baseline. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed).** Status: `FIXED`, `still-open`, with residual noted.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| BIF-01 | High | FIXED | Target guilds now drive the settlement factor. |
| BIF-03 | Medium | FIXED | Scout uses the pest-aware factor. |
| BIF-04 | Medium | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no timing band. |
| BIF-02 | Medium | still-open | No profile/release read tool. |
| BIF-05 | Medium | still-open | Expired releases consume cap. |
| BIF-06 | Medium | still-open | Under-cover branch capitalized out of reach. |
| BIF-07 | Low | still-open | Greenhouse fallback omits beneficial id. |
| BIF-08 | Info | FIXED | Verified working behaviours intact. |

---

## BIF-01 (High) — FIXED: guild suppression reaches settlement

`beneficialSuppression(field, pestId, clock)` filters active releases by `profile.targetPestIds` (`src/farmbench/engine/beneficials.ts:159-185`); `fieldPestSuppression` iterates every profile's target pests and takes the strongest factor (`:244-256` region), and the result is passed into `fieldPestQuality` at `src/farmbench/engine/agronomy.ts:874`. The v3 "field-wide max ignores pest identity" defect is fixed. FIXED.

## BIF-03 (Medium) — FIXED: scout no longer biases against releases

`scout_field` now calls `beneficialFieldFactor(field, state.clock, profile.id)` (`src/farmbench/tools/registry/field-work.ts:526-530`), which delegates to the pest-aware `beneficialSuppression` (`src/farmbench/engine/beneficials.ts:132-137`). The stored `treatment` verdict can now reflect an active release. FIXED.

## BIF-04 (Medium) — PARTIAL: published flags verified; seed 1 unprofitable

`docs/reference/scripted-year-baseline.json` reports seed 1 **−478,835¢ `profitable:false`**, seed 2 **+945,707¢ `true`**, seed 3 **+1,469,650¢ `true`** — 2/3 profitable. `scripts/check-reference-year.ts:13` keeps `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only as the flag threshold; `:40-55` fails closed **both ways** when a published flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable with bidirectional checks. No timing signal exists in scoring — a well-timed and a mistimed release still differ only by cost — and no fresh three-way A/B was re-probed. **Fix:** add a timing/stewardship signal and a seed-1 regression; do not invent constants.

## BIF-02 (Medium) — still-open: no profile/release visibility

`BENEFICIAL_PROFILES` (`src/farmbench/engine/beneficials.ts:15`) has no read tool; no `get_beneficial_profiles` exists. The release result returns only `costCents` and one `suppression` value (`src/farmbench/tools/registry/field-work.ts:1255-1267`) — no efficacy, persistence, `targetPestIds` or `untilDay`. **Fix:** register a read-only profile tool and add active-release `daysRemaining` to field status/observation.

## BIF-05 (Medium) — still-open: cap counts expired releases

`releaseBeneficials` still checks `releases.length >= MAX_BENEFICIAL_RELEASES_PER_FIELD` with no pruning (`src/farmbench/engine/beneficials.ts:82-85`); expiry is only implicit in `beneficialSuppression`'s active filter (`:164-169`). **Fix:** prune expired records (year/day vs `untilDay`) in the night domain pass and count active records only at the cap.

## BIF-06 (Medium) — still-open: under-cover branch unaffordable

`manage_greenhouse action='enable'` still requires a `protectedStructure` and the cheapest structure capital exceeds opening cash (source-verified from v3; runtime not re-probed). Additionally `greenhouseDiseaseFactor` (`src/farmbench/engine/greenhouse-climate.ts`) derives a biological term from a monotonic release counter that does not expire with a paid field release. **Fix:** add a starter structure/grant route or an explicit capital-gate opportunity warning; tie the disease term to active field releases.

## BIF-07 (Low) — still-open: schema omits beneficial id

`manage_greenhouse` fallback keys are still `['action','fieldId','field_id','humidityPct','mode','setpointC','targetHumidityPct']` (`src/farmbench/tools/input-schema-fallbacks.json`), while the handler reads `beneficialId`/`beneficial` (`src/farmbench/tools/registry/greenhouse.ts:94-101`) and defaults to `lady_beetle`. **Fix:** add `beneficialId` and `beneficial` to the fallback entry.

## BIF-08 (Info) — FIXED: verified working behaviours intact

`release_beneficials` posts a balanced `crop_protection`/`cash` ledger entry and stores a capped dated record (`src/farmbench/engine/beneficials.ts:86-125`); `greenhouseDiseaseFactor` reaches settlement (`src/farmbench/engine/agronomy.ts:876-879`) and the owner-only night greenhouse pass runs (`src/farmbench/engine/labor-system.ts:584-589`); trailing neutrality holds because the factor is exactly 1 with no active releases; broad-spectrum spray clears active beneficials. No fix; keep regressions green.

## v3 findings closed by applied fixes

BIF-01 (pest-aware settlement), BIF-03 (scout factor), BIF-04 (publication half only — PARTIAL, not FIXED) plus already-FIXED BIF-08. Retained still-open: BIF-02, BIF-05, BIF-06, BIF-07 and the BIF-04 residual.

## Follow-up re-verification after the later commit

Re-scanned every still-open finding against the landed change set (pests/wildlife, information, imagery, work orders, consultation/soil, core). **No additional finding was demonstrably closed:** no `get_beneficial_profiles` read tool exists; `releaseBeneficials` still checks `releases.length >= MAX_BENEFICIAL_RELEASES_PER_FIELD` with no expiry pruning (`src/farmbench/engine/beneficials.ts:82-85`); `manage_greenhouse` fallback keys still omit `beneficialId` (`src/farmbench/tools/input-schema-fallbacks.json`); the protected-structure capital gate remains (source-verified, runtime not re-probed). New caveat: BIF-04 is PARTIAL — flags truthful but seed 1 unprofitable.
