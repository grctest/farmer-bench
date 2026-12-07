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
