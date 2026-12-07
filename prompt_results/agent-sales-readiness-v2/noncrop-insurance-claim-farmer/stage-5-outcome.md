# Stage 5 — Outcome

Does a fixed-seed year show one real cash posting and no duplicate claim?

## Result: works for the duplicate guard and real posting; the amount can be unearned.

## Probe

- Command (not executed): `bun run farmbench -- --seed 42 --scenario standard --days 365`
- Fixed seed: 42. Ledger delta: not measured (not re-probed).

## Evidence matrix

| Claim | Source symbol | file:line | Evidence class |
| --- | --- | --- | --- |
| Claim posts cash debit / `other_income` credit | `claim_non_crop_loss` ledger | src/farmbench/tools/registry/insurance.ts:1306-1322 | source-verified |
| Settled-claim key per policy/reference/year blocks replay | `nonCropSettledClaimKey`, `ALREADY_FILED` | src/farmbench/engine/non-crop-insurance.ts:378-401; src/farmbench/tools/registry/insurance.ts:1243-1260 | source-verified |
| Claim count persisted for next premium | funds markers | src/farmbench/tools/registry/insurance.ts:1336-1342 | source-verified |
| Premium posted at Night on renewal day | `settleDueNonCropPremiums` | src/farmbench/engine/finance/lending-night.ts:127 | source-verified |
| Claim notice notice recorded | `NON_CROP_CLAIM_PAID` | src/farmbench/tools/registry/insurance.ts:1344-1354 | source-verified |

## Trace notes

The indemnity is a real, single cash posting, and the persisted settled key prevents a second payment for the same reference in the same year. The weakness is not duplication but entitlement: the book-value fallback (Stage 4) can pay a claim with no loss event, once per asset per year.
