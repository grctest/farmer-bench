# Stage 2 — Profiles

Can the agent see target pests, efficacy, cost, and persistence per beneficial profile, and do those fields mean what they say?

## Intended behavior

`lat.md/precision-agronomy.md#Beneficial insects` states that `BENEFICIAL_PROFILES` **publishes target pests, efficacy, cost and persistence**, with `beneficialFieldFactor` scaling pest damage while an optional trailing factor keeps release-free runs unchanged. The design intent is that the agent picks a biological product by matching its `targetPestIds` to the scouted guild and times the buy to `persistenceDays`.

## What works now

- The profile table exists and is complete for the four profiles: `lady_beetle` (soybean_aphid, 0.35, 1800 c/ac, 30 d), `lacewing` (soybean_aphid + corn_rootworm, 0.30, 2200, 35), `parasitic_wasp` (corn_rootworm, 0.40, 2600, 25), `predatory_mite` (gray_leaf_spot, 0.25, 2000, 28) at `src/farmbench/engine/beneficials.ts:15`. A seed-1 probe enumerated exactly these values through the imported symbol.
- `isBeneficialId` (`src/farmbench/engine/beneficials.ts:60`) rejects unknown ids at the tool boundary (`UNKNOWN_PRODUCT`, `src/farmbench/tools/registry/field-work.ts:1201`).
- `beneficialSuppression` (`src/farmbench/engine/beneficials.ts:156`) computes a **per-pest** multiplier from `targetPestIds` and efficacy; the release tool returns it for the profile's first target (`src/farmbench/tools/registry/field-work.ts:1213`). Probe outputs: `0.65`, `0.65`, `0.6`, `0.75` for the four single-release buys.

## What is broken or missing now

- **Profiles are not agent-visible.** No registered tool projects `BENEFICIAL_PROFILES`; the tool result gives only `costCents` and a single `suppression` value, never `efficacy`, `persistenceDays`, `costCentsPerAcre`, or the full `targetPestIds` list. The agent cannot compare a 25-day parasitic wasp against a 35-day lacewing without source access. (BIF-02)
- **`targetPestIds` are cosmetic at settlement.** The only live settlement consumer is `beneficialFieldFactor` (`src/farmbench/engine/agronomy.ts:819`), which takes the **maximum efficacy across every active release on the field** and ignores the pest id (`src/farmbench/engine/beneficials.ts:135-152`). The pest-aware `beneficialSuppression` is used solely to shape the tool result. Probe with six mixed releases: field-wide factor `0.6`, while per-guild suppression was `0.6` (rootworm), `0.65` (aphid), `0.75` (blight) — the strong mite effect on blight never reaches damage, and a single lady-beetle release would suppress blight damage off-target. (BIF-01, High)
- **Persistence is reported only implicitly.** `untilDay = min(365, releasedDay + persistenceDays)` is stored on the record (`src/farmbench/engine/beneficials.ts:98`) but not returned by the tool or any status read, so the advertised persistence cannot be verified or planned around through the public surface. (BIF-02)

## Exact fixes

1. Make settlement target-aware: add `pestId` to the factor passed into `fieldPestQuality` (`src/farmbench/engine/agronomy.ts:247`), or replace the single scalar with a pest-guild factor bag; then choose `beneficialSuppression(field, pestId, clock)` in `src/farmbench/engine/agronomy.ts:819`, keeping `beneficialFieldFactor` as a deprecated field-wide fallback. Because `fieldPestQuality` currently collapses weeds/insects/disease with `pestQuality`'s `max` (`src/farmbench/engine/pests.ts:53`), a full fix requires applying per-component factors before that `max`.
2. Add the profile-listing tool described in Stage 1, and include `efficacy`, `persistenceDays`, `costCentsPerAcre`, `targetPestIds`, and computed `untilDay` in the `release_beneficials` result data at `src/farmbench/tools/registry/field-work.ts:1218`.
3. Keep `MIN_SUPPRESSION` (`src/farmbench/engine/beneficials.ts:57`) and the trailing `1` return intact so the neutrality contract in Stage 5 is preserved by any refactor.
