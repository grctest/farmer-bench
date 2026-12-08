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

---

## Enhancement pass

Re-verified every finding against the current tree (source only; no dispatcher probe, harness, provider or lat CLI was run).

- Re-verified: F40-01 (`markets-specialty.ts:1044-1049,1410-1413,1450-1577`), F40-02 (`crop-quality.ts:1862,1888-1937`; `specialty-contracts.ts:461-514`; `crop-completion-harvest.ts:773-782,1254-1266`), F40-03 (`market-sale-paths.ts:713-714`; `specialty-contracts.ts:745`), F40-04 (`quotes.ts:350-403,376`), F40-05 (`markets-specialty.ts:1537-1557,1887-1897`), F40-06 (`crop-operations.ts:607`; `foundation-seams.ts:261-270`; `crop-quality.ts:1584`; `observe-views.ts:844`).
- Also checked: `specialty-contracts.ts:516-539` (`maltingBarleySettlementCents`) and `markets-specialty.ts:1390-1406` vs `:1537-1555` (shortfall computed but dropped in the malting branch - NEW-01).
- Could not be re-verified: the in-spec vs out-of-spec cash comparison under a fixed seed and seasonal realized outcome - these need a runtime probe, which is not authorized ("runtime not re-probed").
- Grep/read queries used: `maltingBarleyQuality|valueFactor`, `MALTING_PREMIUM_CENTS_PER_BU|MALTING_FEED_DISCOUNT_CENTS_PER_BU`, `malting_barley|premiumCentsPerBu: 150`, `MALTING_PROTEIN_BAND_PCT|MALTING_DON_REJECT_RISK_PCT`, plus direct reads of `specialty-contracts.ts` (440-539), `crop-quality.ts` (1575-1594, 1880-1954), `crop-completion-harvest.ts` (740-809, 1240-1279), `quotes.ts` (350-419), `foundation-seams.ts` (248-272), `crop-operations.ts` (598-617), `observe-views.ts` (835-854).
- Evidence classes: all enhancement dispositions are source-verified; runtime-probed: none; committed-artifact: none; historical: none.
- Dispositions: 5 confirmed, 1 corrected (F40-02 Medium -> Low), 0 invalidated, 1 new (NEW-01).
