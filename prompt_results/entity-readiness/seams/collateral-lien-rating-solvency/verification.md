# Verification

Re-derived from the current `src/` and `lat.md/` tree on **2026-12-29**.
Evidence class for every row: **source-verified**. No fixed-seed dispatcher
probe was executed (`runtime-probed` absent).

## Probe design recorded (not executed)

- Seed: `3`
- Ruleset: `realism_v1`
- Opening scenario: `standard`
- Horizon: 365 days (day 1 → day 365)
- Catalog: default run bundle

## Prompt-cited symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/**/*.ts` |
|---|---|---|---|---|
| `src/farmbench/engine/lender.ts#lienSaleGuard` | yes | yes | yes | 41 |
| `src/farmbench/engine/credit.ts#pledgedCollateralValueCents` | yes | yes | yes | 4 |
| `src/farmbench/engine/credit.ts#applyCreditRatingEvent` | yes | yes | yes | 4 |
| `src/farmbench/engine/credit.ts#applyOverdraftDistress` | yes | yes | yes | 3 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 |
| `src/farmbench/engine/credit.ts#lenderStandingTermFactor` | yes | yes | yes | 9 |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | yes | yes | yes | 3 |
| `src/farmbench/engine/lender.ts#hasWarehouseReceipt` | yes | yes | yes | 8 |

## Additional symbols traced this pass

| Symbol | File:line | Role |
|---|---|---|
| `resolveCollateralValueCents` | `engine/lender.ts:774` | state-derived pledge value |
| `deriveCollateralFunds` | `engine/lender.ts:841` | rebuild `collateral_value:` from live pledges |
| `lienSaleDecision` | `engine/lender.ts:924` | shared guard/query decision |
| `lienSaleStatusForLot` | `engine/lender.ts:961` | lot badge / refusal parity |
| `fishLienSaleGuard` | `engine/lender.ts:992` | fish lot guard |
| `pledgedCollateralHeadroomCents` | `engine/credit.ts:1009` | 60% draw headroom |
| `lenderStandingBand` | `engine/lender.ts:1469` | band from breaches/package/rating |
| `LENDER_BAND_TERMS` | `engine/lender.ts:393` | band → limit/spread |
| `operatingLineLimit` | `engine/lender.ts:411` | lesser-of ceiling + band haircut |
| `lenderLineLimitCents` | `engine/lender.ts:456` | persisted year ceiling |
| `borrowOperatingLine` | `engine/finance.ts:291` | draw posting |
| `operatingLineRateBps` | `engine/finance/lending-night.ts:72` | charged line rate |
| `bankruptcyReason` | `engine/scoring.ts:1911` | terminal failure authority |
| `terminalSettlementPayout` | `engine/scoring.ts:1825` | forced-basis payout cap |
| `lotSettlementGuard` | `tools/settlement-guard.ts:56` | tool-layer shared outlet guard |

## Files cited

- `src/farmbench/engine/lender.ts` — present
- `src/farmbench/engine/credit.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/finance.ts` — present
- `src/farmbench/engine/finance/lending-night.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/fsa.ts` — present
- `src/farmbench/tools/registry/finance-credit.ts` — present
- `src/farmbench/tools/registry/finance.ts` — present
- `src/farmbench/tools/registry/community.ts` — present
- `src/farmbench/tools/settlement-guard.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/finance.md#Credit and debt` | yes |
| `lat.md/finance.md#Lender covenants and collateral` | yes |
| `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |

## Checks performed

- Read `lat.md/` non-test docs plus root `README.md` and `CHANGELOG.md` first.
- Verified each prompt-cited symbol exists, is exported, and has callers.
- Traced handler → engine mutation → Night caller → observation → ledger /
  scoring for each of the five stages.
- Cross-checked every sale outlet that consumes a collateralizable asset for a
  `lienSaleGuard` / `lienSaleStatusForLot` / `lotSettlementGuard` call.
- Re-checked the three prior caveats: F1 closed; F2 and F3 still open; added
  F4 (Low).
- Confirmed no free-cash path in `applyOverdraftDistress` or
  `terminalSettlementPayout`.

## Summary

- Prompt anchors checked: 8; missing: 0; zero-caller: 0; unexported: 0.
- `lat.md` references unresolved: 0.
- Open findings: F2 (High), F3 (Medium), F4 (Low).
- Closed finding re-verified: F1.
- Runtime probe: not authorized, not run.
- Files modified by this audit: none outside the report directory.

