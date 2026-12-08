# Consequence audit — cover mix (`cover_mix`)

## Scope
The `cover_mix` cover-crop stand, the intercrop seams (`plant_intercrop`,
`terminate_intercrop`, `graze_cover_crop`), the soil legacy (N credit, weed
seedbank, +2% follower quality) and the no-sale guard. This crop is unsellable
by design; the service credit is the real economic loop.

## Run identity
- seed `1` (2, 3); `standard`; "standard diversified farm"; `full`; `herd`; `baseline`; `standard`; `pragmatist`
- horizon `365` days (`730` for weed-seedbank/year-boundary); `realism_v1` for zone/frost seams
- **Runtime behaviour: not re-probed.** No probe/tests/lint/typecheck/lat CLI.

## Overall verdict
**Partially functional.**

The cover-mix loop is real: interseeding is priced (`INTERCROP_PROFILES.cover_mix`,
`src/farmbench/engine/intercropping.ts:77`), termination banks nitrogen and
residue (`terminateIntercrop`, `:432`; `applyCoverTerminationNitrogen`,
`src/farmbench/engine/crop-operations.ts:1448`), the 5,000¢/ac service credit is
posted once per field-year to cash/other-income with a history watermark
(`crop-operations.ts:1465-1495`), weed-suppression multiplies the seedbank by
0.85 (`crop-operations.ts:1457`), and the successor gets +2% quality unless it
is canola (`src/farmbench/engine/crop-quality.ts:664`). Null price
(`cover_mix.json:50`) keeps it out of sale.

Evidence-backed gaps:
- The 5,000¢/ac service credit is posted only by the whole-field cover-stand
  completion path, not by the `terminate_intercrop` tool path
  (`intercropping.ts:432` posts N/residue but no service credit).
- `residueFateNitrogenCreditKgHa` is documented as ADVISORY until a termination
  caller threads fate (`src/farmbench/engine/soil.ts:955`).

## Technical-support result
Strong for seeding, termination, N credit, weed suppression and the
no-sale guard; the two termination paths differ in whether the service credit posts.

## Economic result
Sound for the service credit once-per-field-year watermark; the intercrop-path
credit asymmetry is an economic gap.

### Enhancement pass
- Overall verdict: **Partially functional -> Partially functional** (unchanged).
- Finding counts: **2 confirmed / 0 corrected / 0 invalidated / 1 new** (see
  `findings-and-fixes.md#Enhancement pass summary`).
- Material delta: the zoned `terminate_cover` path also never posts the 5,000¢/ac
  service credit (`crop-zone-commit.ts:580-589` -> `terminateZoneCover`), so C-01's
  fix must be a single watermarked helper shared by the whole-field, intercrop and
  zoned paths (NEW-01). No runtime probe was run.

## Files
`gate-01..gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
