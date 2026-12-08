# Verification — cover mix

## Fixed evidence setup
seed `1` (2, 3); `standard`; "standard diversified farm"; `full`; `herd`; `baseline`; `standard`; `pragmatist`; horizon `365` (`730` for weed-seedbank/year-boundary); `realism_v1` for zone/frost.

## Runtime status
**Not re-probed.** No probe/tests/lint/typecheck/lat CLI/providers.

## Queries / reads used
- `src/farmbench/catalog/data/crops/cover_mix.json`.
- Read `engine/intercropping.ts` (1–259, 432–541).
- Read `engine/crop-operations.ts` (1390–1499).
- Read `engine/scoring.ts` (890–919).
- Read `engine/soil.ts` (935–974).
- `grep SOIL_SERVICE_CREDIT_MEMO`, `grep advanceWeedSeedbank`.

## Verified
- Interseed/terminate/graze handlers and guards.
- N credit derivation, residue, weed suppression.
- Service credit once-per-field-year watermark and ledger posting.
- Null-price no-sale; successor +2% quality.
- Two termination paths differ on the service credit (C-01).

## Could not verify
- Full dispatcher success (no probe).
- Residue-fate thread end-to-end (C-02).
- Frost/seeding alerts beyond the intercrop alert.

## Evidence-class summary
source-verified: majority. committed-artifact: catalog/lat.md. runtime-probed: none. historical: none relied on.

## Enhancement pass

Re-verified against current source (seed 42, standard ruleset, 365-day horizon; runtime not re-probed):

- `intercropping.ts:42-84`, `:162-213`, `:432-480`, `:499-512`, `:515-567` - profiles, interseed,
  termination (N/residue only, zero cost), competition factor, alerts.
- `crop-operations.ts:1339-1512`, `:1533-1577` - service-credit watermark and posting, residue-fate
  parameter, and the terminate_cover dispatch.
- `crop-zone-commit.ts:580-589`; `crop-zones.ts:806-828` - zoned cover termination writes zone
  history but no service-credit ledger entry (NEW-01).
- `soil.ts:949-999` - residue-fate helpers remain ADVISORY; no caller threads `residueFate`.
- `scoring.ts:895-914` - the NAV reader de-duplicates by memo and stays consistent with the history
  watermark.
- `cover_mix.json` - Sep 1-Oct 5 window, `interseed_allowed: true`, null `base_price`, 5,000¢/ac
  service credit.

Could not re-verify: full dispatcher success, residue-fate end to end, frost/seeding alerts beyond
the intercrop alert.

Queries used: `grep`/`read` for `cover_mix`, `terminateIntercrop`, `COVER_TERMINATION_CROP_IDS`,
`residueFate`, `residueFateCreditForBiomass`, `COVER_MIX_SERVICE_CREDIT_CENTS_AC`,
`soilServiceCreditCents`, `terminateZoneCover`, `serviceCreditPostedYearIndex`, `intercropAlerts`.

Evidence-class summary: all enhancement claims source-verified; committed-artifact: catalog values
(`cover_mix.json`); runtime-probed: none; historical: none relied on.

Note: the prompt's implementation-map files `lat.md/agent-readiness.md`,
`lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` do
not exist in the current tree (stale references); `lat.md/crops.md` and `lat.md/crop-operations.md`
were used instead.
