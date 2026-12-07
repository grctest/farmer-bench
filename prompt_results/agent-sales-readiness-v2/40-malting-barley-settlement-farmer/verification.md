# 40 - Verification

## Fixed evidence setup

- Seed: 42 (brief default; the prompt suggests `--seed 1`, but no run was executed)
- Ruleset: current single ruleset
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime status: **not re-probed** - no dispatcher probe, harness, model provider or lat CLI was run

## What was verified

| Area | Verified | Evidence |
|---|---|---|
| `maltingBarleyQuality` state-derived and live | Yes | `crop-quality.ts:1888-1937`, `:2334-2348` |
| Protein originates from nitrogen | Yes | `crop-operations.ts:607` |
| Germination decays in storage and downgrades | Yes | `crop-quality.ts:1519`, `:1584` |
| `MALTING_PREMIUM`/`MALTING_FEED_DISCOUNT` consumed | Yes | `market-sale-paths.ts:713-714`, `markets-specialty.ts:1520-1524` |
| `maltingBarleySettlementCents` live | Yes | `specialty-contracts.ts:517-539`, `markets-specialty.ts:1537-1543` |
| `maltingContractClaimStatus` live and readable | Yes | `specialty-contracts.ts:461-514`, `markets-specialty.ts:1450-1502` |
| Caller spec/price args ignored | Yes | `markets-specialty.ts:1420-1424`, `:1506-1519` |
| Contract required for malting branch | No | `markets-specialty.ts:1410-1413` |
| `valueFactor` consumed | No | searched settlement; not read |
| Feed discount published | No | `quotes.ts:350-403` |

## What could not be verified

- The actual in-spec vs out-of-spec cash comparison under a fixed seed: requires running the harness (forbidden).
- Whether an in-spec malting-grade lot is easy to produce in one season from the starting scenario: depends on weather, N, timing and storage; not executed.
- Buyer-standing effects: none found in the malting branch, but a full-run trace was not executed.

## Queries used

- `grep` for `identityPreservedSettlementCents|specialtyIdentityGates|maltingBarleySettlementCents|maltingContractClaimStatus|maltingBarleyQuality|deriveIdentityRecord|MALTING_PREMIUM_CENTS_PER_BU|MALTING_FEED_DISCOUNT_CENTS_PER_BU|specialtyMarketToolEntries|cleanoutComplete`
- `grep` for `proteinPct|germinationPct`
- `grep` for `malting` in `grade-discounts.ts`
- Direct reads: `specialty-contracts.ts` (452-540, 684-1040), `markets-specialty.ts` (980-1304, 1300-1639), `crop-quality.ts` (1860-1939, 2300-2352), `quotes.ts` (350-403)

## Evidence-class summary

- source-verified: all findings and stage claims
- runtime-probed: none
- committed-artifact: none used
- historical: none used

No files outside `prompt_results/agent-sales-readiness-v2/40-malting-barley-settlement-farmer/` were modified.
