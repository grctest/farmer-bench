# Findings and fixes — beneficial-insects farmer (v3)

Severity-ranked findings from current code and seed-1 probes. `FIXED` means verified in the current tree; `still-open` matches the cross-persona economic gaps in `lat.md/agent-readiness.md`; `NEW` was surfaced by this persona. This is a new prompt with no v1/v2 folder, so there are no prior scenario findings to re-status; the sibling IPM audit was used only for format.

## BIF-01 — High — NEW — Target guilds are cosmetic at settlement

`BENEFICIAL_PROFILES[*].targetPestIds` drives only the display value `beneficialSuppression` in the `release_beneficials` result (`src/farmbench/tools/registry/field-work.ts:1213`, `src/farmbench/engine/beneficials.ts:156`). Settlement instead passes the field-wide `beneficialFieldFactor` (`src/farmbench/engine/beneficials.ts:131`) into `fieldPestQuality` (`src/farmbench/engine/agronomy.ts:819`), which takes the max efficacy across all active records and ignores pest identity. Probe with six mixed releases: field factor `0.6` while per-guild suppression was rootworm `0.6`, aphid `0.65`, blight `0.75`; a predatory-mite-only field would still suppress aphid damage off-target while under-applying its own blight efficacy.

**Fix:** add a pest-aware factor bag through `fieldPestQuality` (`src/farmbench/engine/agronomy.ts:247`); compute `beneficialSuppression(field, pestId, clock)` per pest component before `pestQuality`'s `max` (`src/farmbench/engine/pests.ts:53`); keep `beneficialFieldFactor` as the default-1 trailing fallback for neutrality.

## BIF-02 — Medium — NEW — Profiles, active releases, and expiry are not agent-visible

No tool projects `BENEFICIAL_PROFILES` (`src/farmbench/engine/beneficials.ts:15`). `buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) has no beneficial/guild/release fields and `get_field_status` rows (`src/farmbench/tools/registry/observability.ts:158`) omit `field.beneficials`. The release result gives only `costCents` and one `suppression` value — never efficacy, persistence, `targetPestIds`, `untilDay`, or remaining days. An agent cannot match guild to product or time a top-up.

**Fix:** register a `get_beneficial_profiles` read tool in `src/farmbench/tools/registry/field-work.ts`; extend `get_field_status` and `buildObservation` with active releases and `daysRemaining`; add `releasedDay`, `untilDay`, `persistenceDays` to the result at `src/farmbench/tools/registry/field-work.ts:1218`.

## BIF-03 — Medium — NEW — Scout advisory recommends spraying away live beneficials

`scout_field` builds its quality from `fieldPestQuality` with only ten arguments (`src/farmbench/tools/registry/field-work.ts:495-504`), so `beneficialFactor` stays at its default 1. `pressure = 1 - quality` then drives `pestTreatmentDecision` (`src/farmbench/tools/registry/field-work.ts:1423`, `src/farmbench/engine/pests.ts:338`), which can return `treat: true` and is persisted in `scoutingEntry.treatment` (`src/farmbench/tools/registry/field-work.ts:605`). `sprayThresholdBlock` (`src/farmbench/tools/registry/field-work.ts:181`) consumes that same biased history.

**Fix:** pass the active beneficial factor (or the per-guild map from BIF-01) into the scouting quality call and recompute the stored treatment verdict when a release becomes active.

## BIF-04 — Medium — still-open — No profit reward, no timing signal

Three seed-1 full seasons: no release NAV `20,754,682`; day-30 release `20,650,682`; day-330 release `20,650,682` — delta equals the 104,000-cent cost for both timings. In-window `pestQuality` did improve (0.590 → 0.754) and `cumulativeQuality` rose modestly, but `biologicalYieldPerAcre` stayed 0, so quality never reached saleable value. Matches the known fixed-cost/yield calibration gap in `README.md` and `lat.md/agent-readiness.md`.

**Fix:** make `yieldPotentialPerAcre`/`biologicalYieldPerAcre` non-zero for a catalog-seeded stand (`src/farmbench/engine/phenology.ts#createCropStand`, `src/farmbench/engine/yield.ts#yieldPotential`), then add a fixed-seed regression in `tests/unit/agent-readiness-*.test.ts` asserting NAV rises above cost for a threshold-crossing, well-timed release and not for a mistimed one.

## BIF-05 — Medium — NEW — Expired releases permanently consume the six-slot cap

`MAX_BENEFICIAL_RELEASES_PER_FIELD = 6` (`src/farmbench/engine/beneficials.ts:54`) counts every stored record. No night pass prunes expired ones; the spray-clearing filter keeps expired records and removes only active ones (`src/farmbench/engine/crop-operations.ts:627`). Probe: the seventh buy returned `RECORD_CAP_EXCEEDED`, leaving six. Invariants mirror the cap at `src/farmbench/engine/state/invariants-extra.ts:300`.

**Fix:** prune `releasedYearIndex < clock.yearIndex || clock.day > untilDay` in the night domain pass (`runNightDomainPasses`, `src/farmbench/engine/labor-system.ts:535`) and count active records only; update the invariant predicate if the stored-shape contract changes.

## BIF-06 — Medium — NEW — Under-cover branch unreachable on the canonical opening

`manage_greenhouse action='enable'` requires `field.protectedStructure` and returned `PREREQUISITE` on seed 1. `buildProtectedStructure` checks `cashCents < acres × capitalCentsPerAcre` (`src/farmbench/engine/protected-cultivation.ts:130`); the cheapest structure (cold frame, 600,000 c/ac) costs 24,000,000 cents on 40-acre `F-001` versus 10,000,000 opening cents. Additionally `greenhouseDiseaseFactor` derives its biological reduction from a monotonic `climate.beneficialReleases` counter (`src/farmbench/engine/greenhouse-climate.ts:111`), which does not expire with the paid field release.

**Fix:** add a starter structure to the opening scenario, a financing/grant route, or an explicit capital-gate warning in the opportunity text (`src/farmbench/engine/profit-opportunities.ts:77`); tie the disease-factor biological term to active field releases.

## BIF-07 — Low — NEW — Greenhouse tool schema omits the beneficial id

`manage_greenhouse` fallback keys are `action, fieldId, field_id, mode, setpointC` (`src/farmbench/tools/input-schema-fallbacks.json`), but the handler reads `beneficialId` / `beneficial` (`src/farmbench/tools/registry/greenhouse.ts:92`) and silently defaults to `lady_beetle`. Native tool callers cannot choose the under-cover species.

**Fix:** add `beneficialId` and `beneficial` to the `manage_greenhouse` fallback entry or its hand-written schema, mirroring the `release_beneficials` entry.

## BIF-08 — Info — FIXED — Verified working / post-doc remediation confirmed

- `release_beneficials` is exposed, reachable, posts a balanced `crop_protection`/`cash` ledger entry, charges exact per-acre cost, stores a capped dated record, and returns a suppression value (`src/farmbench/tools/registry/field-work.ts:1187`, `src/farmbench/engine/beneficials.ts:71`).
- Suppression reaches settlement and respects the window (seed-1 day-40 `pestQuality` 0.590 → 0.754; baseline after expiry) via `src/farmbench/engine/agronomy.ts:819` and `src/farmbench/engine/agronomy.ts:273`.
- Trailing neutrality holds: factor is exactly 1 without releases and two identical no-release runs serialize identically.
- `greenhouseDiseaseFactor` now reaches crop settlement (`src/farmbench/engine/agronomy.ts:823`) and `advanceGreenhouseNight` runs on owner-only farms (`src/farmbench/engine/labor-system.ts:551`, `src/farmbench/engine/labor-system.ts:585`). The design-doc gap in `lat.md/crops.md#Greenhouse climate and IPM` is stale for these two points.
- Broad-spectrum spray clears active beneficials (`src/farmbench/engine/crop-operations.ts:627`), so chemical and biological control genuinely trade off.

No code change required; keep BIF-01/BIF-05 refactors from regressing these contracts.
