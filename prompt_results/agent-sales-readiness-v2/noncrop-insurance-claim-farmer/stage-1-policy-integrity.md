# Stage 1 - Policy integrity

Does the policy round-trip through encode and decode, and does status expose sum insured,
coverage share and notice day?

- Probe command (intended): `bun run farmbench smoke --seed 1`, then
  `enroll_non_crop_policy {policyId: <real structure>, sumInsuredCents, deductibleCents,
  renewalDay}`, `get_non_crop_insurance {policyId}` and a raw decode comparison.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (read-only path; source-only audit).

## Source symbols inspected

- `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy` :415-453,
  `#decodeNonCropPolicy` :456-496, `#findNonCropPolicy` :499-508,
  `#NON_CROP_POLICY_PREFIX` :354, `#COINSURANCE_REQUIRED_PCT` :60,
  `#CLAIM_NOTICE_DAYS` :100.
- `src/farmbench/tools/registry/insurance.ts#enroll_non_crop_policy` :1270-1399,
  `#get_non_crop_insurance` :1119-1250.

## Verdict: works

- `encodeNonCropPolicy` validates every field (policy id, whole-cent amounts, finite
  rate, renewal day 1..365) and writes a colon-separated string; `decodeNonCropPolicy`
  parses exactly 8 parts, validates the numeric fields, and returns null for anything
  malformed - a corrupted record fails closed.
- Enrollment requires a real insured asset (`hasInsuredAsset`), derives the rate from the
  asset class, and persists the record on `programsState.applications`.
- The read tool exposes the full record (sum insured, carried, required, deductible,
  renewal day), the notice window (`CLAIM_NOTICE_DAYS` 30), the coinsurance percentage
  `min(1, carried/required)` and the settled-claim key.

No defect found in this stage.

Findings: none.
