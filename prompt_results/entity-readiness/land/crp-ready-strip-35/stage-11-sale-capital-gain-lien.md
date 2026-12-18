# Stage 11 — Sale, capital gain and lien

**Verdict: Fully functional.** `sell_land` honours the lien guard, posts once, releases the mortgage, removes the parcel from NAV and cannot be sold twice. Evidence: source-verified. Persona: seed `1`, standard, 365 days; runtime not re-probed.

## Complete trace

| Gate | Symbol / path | Registration | Handler → mutation | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `sell_land`, `pay_off_lien`, `release_lien` | `leases.ts` order 29.2 domain `leases` phase `M/A/E`; `finance-credit.ts:998,898` | — | — | — | — | `leases.ts:1042–1049`; `finance-credit.ts:898,998` | source-verified |
| Reachable | sale | owned parcel; no live growing stand | `UNKNOWN_PARCEL`, `SALE_REQUIRES_LIEN_RELEASE`, `CROP_STAND_BLOCKS_SALE` with `terminate_crop`/`harvest_field` | — | enabling tools named | — | `leases.ts:1056–1117` | source-verified |
| Executed | lien guard | `lienSaleGuard(programsState.applications, parcelId)` | refuses pledged collateral before pricing | unchanged on refusal | `SALE_REQUIRES_LIEN_RELEASE`, `pay_off_lien`→`release_lien` | no posting | `leases.ts:1059–1073`; `finance.md#Lender covenants and collateral` | source-verified |
| Executed | quote / gain / net | engine-only | `parcelSaleQuoteCents(book basis)`, `revaluedLandQuoteCents`, `parcelCostBasisCents`, `parcelCapitalGainCents`, `parcelSaleNetCashCents` | — | caller `salePriceCents`/`costBasisCents` echoed in `ignoredArgs` | once | `parcel-transfers.ts:91–151`; `leases.ts:1131–1171` | source-verified |
| Effective | once-post | single `postLedgerEntry` | cash (or payable), `professional_fees` debit, `term_loan` debit for mortgage payoff, `land` credit at book basis, `other_income` credit for gain | removes parcel + its fields; filters paid mortgage loans from `termLoans`; clears `crp:` application and CRP conservation restriction | returns all components + `callerPricing.status` | balanced posting; no double sale (parcel gone) | `leases.ts:1196–1306` | source-verified |
| Settled / NAV | `computeDetailedNav` / `forcedLiquidationBreakdown` | scoring | sale removes the land asset from NAV; gain already in cash/other_income; forced land haircut 0.9 for unsold land | `assertLand` requires owned market value | `get_nav_breakdown` | NAV once | `scoring.ts:1370,1922`; `invariants.ts:1660` | source-verified |

## Evidence matrix

| Claim | Source | Class | Verdict |
|---|---|---|---|
| `sell_land` honours `lienSaleGuard` / `SALE_REQUIRES_LIEN_RELEASE` | `leases.ts:1059–1073` | source-verified | Pass |
| `parcelSaleNetCashCents`, `parcelCapitalGainCents` used | `leases.ts:1166–1171`; `parcel-transfers.ts:91–102,146–151` | source-verified | Pass |
| `forcedLiquidationBreakdown`, `computeDetailedNav` consume land state | `scoring.ts:1370,1922` | source-verified | Pass |
| Sale posts once, releases lien/mortgage, removes parcel from NAV | `leases.ts:1196–1267` (one post, loan filter, parcel/field filter) | source-verified | Pass |
| Cannot be sold twice | second call → `UNKNOWN_PARCEL` (`leases.ts:1056–1058`) | source-verified | Pass |

## Findings

- None in this stage. LAND-D (parity invariant) is a cross-cutting caveat recorded in stage 12 / findings-and-fixes, not a sale-posting defect.

## Resolved since prior audit

- Lien guard names `pay_off_lien` until payoff and `release_lien` after, matching the finance docs; a sale clears the CRP election/restriction so a later re-purchase cannot collect a stale rental (`leases.ts:1180–1195,1268–1280`).
