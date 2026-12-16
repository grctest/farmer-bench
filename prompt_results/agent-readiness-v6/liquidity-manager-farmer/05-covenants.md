# Stage 5 - Covenants

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `file_lender_package`, `pledge_collateral`, `release_lien`, `get_lender_status` registered |
| Reachable | Pass - M/A/E |
| Executed | Pass (source) - Night covenant check |
| Effective | Pass (source) - tests, remedies, rates |
| Observable/recoverable | **Partial** - what-if argument shapes differ between status tools (`V34-02`); unconsented draws leave a permanent marker (`F34-02`) |
| Settled/durable | Pass (source) |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Seven covenant names and thresholds | `src/farmbench/engine/lender.ts#LENDER_COVENANTS`, `#COVENANT_THRESHOLDS` | SV |
| Check day is 306; review window days 1-30; line due day 275 | `#COVENANT_CHECK_DAY`, `#REVIEW_WINDOW_OPEN_DAY`, `#REVIEW_WINDOW_CLOSE_DAY`, `#OPERATING_LINE_DUE_DAY` | SV |
| Covenant check at Night | `src/farmbench/engine/finance/lending-night.ts#covenantsNight` | SV |
| Remedy applies fees/rates | `src/farmbench/engine/lender.ts#covenantRemedy` | SV |
| Lender what-if args are read only under `whatIf` | `src/farmbench/tools/registry/finance.ts:1499-1560` (`get_lender_status`) | SV |
| Credit status uses a different what-if surface | `src/farmbench/tools/registry/finance.ts` (`get_credit_status`, line 1254) | SV |
| Lien sale guard is shared by outlets | `src/farmbench/engine/lender.ts#lienSaleGuard`, `#lienSaleStatusForLot` | SV |
| Unconsented draws write a covenant marker | `src/farmbench/engine/credit.ts#COVENANT_COLLATERAL_SALE_MARKER`, `#withCovenantMarker` | SV |

## Trace

- Tools: package/collateral/release; status reads.
- Availability: documents, eligible collateral.
- Handler mutation: applications markers, pledge records, line consent.
- Night: covenants.
- Persisted state: pledged ids, lien releases, breach records.
- Observation: covenant results and breaches.
- Ledger/NAV: pledged assets keep NAV but raise line headroom at 60%.
- Rejection/recovery: `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien`.

## Notes

`V34-02` is a shape-parity issue: the same what-if concept (`receivablesCents`, `debtCents`, `ebitdaCents`, `maxRatio`, `guaranteePct`) is spelled differently or absent across the two status tools, so an agent cannot compare them directly.
