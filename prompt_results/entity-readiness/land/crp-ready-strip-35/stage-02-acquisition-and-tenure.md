# Stage — Acquisition and tenure — CRP-ready strip 35 — Fully functional

Audited against current `src/` for entity `crp_ready_strip_35`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| Closing cost pct = 2 | SV | `parcel-transfers.ts:13,85-90` | PASS — PARCEL_CLOSING_COST_PCT=2 |
| Basis, capital gain, quote, net cash | SV | `parcel-transfers.ts:94,113,138,149` | PASS — all state-derived |
| Tenure flips to owned; NAV counts value | SV | `registry/leases.ts:659-694; scoring.ts#computeNav` | PASS |
| LTV-bounded down payment | SV | `parcel-transfers.ts:17,63-82; registry/leases.ts:585-596` | PASS (FIXED) |
| Bounded revaluation, single posting | SV | `parcel-transfers.ts:36-61; registry/leases.ts:665,853` | PASS (FIXED) |

## Complete trace

- **Tool**: `buy_land` / `sell_land` — single registry entries, domain leases, phase M/A/E (registry/leases.ts:504,759).
- **Schema**: `parcelId`/`parcel_id`, `financed`, `amountCents`, `salePriceCents` (ignored); caller aliases admitted, no shadow registration.
- **Availability**: Requires an owned or leasable catalog parcel; `NOT_FOR_SALE`/`UNKNOWN_PARCEL`/`ALREADY_HELD` are specific and non-destructive.
- **Handler**: `buy_land` clamps down payment to `parcelMinimumDownPaymentCents`, posts one ledger entry, records purchase basis; `sell_land` applies lien guard, crop-stand guard, engine quote and one ledger entry.
- **Mutation**: `LandParcelState.tenure` flips to owned; mortgageBalanceCents set; on sale the parcel and its fields are removed, so a second sale returns `UNKNOWN_PARCEL`.
- **Night**: Mortgage/rent settlement continues through financial-lifecycle.ts/lending-night.ts after acquisition.
- **State**: Basis persisted via `recordPurchaseBasis`; market value persisted via `revaluedLandQuoteCents`; invariants reject duplicate parcel ids.
- **Observation**: Responses disclose quoteSource, minimumDownPaymentCents, maxLtvPct, ignoredArgs, capitalGainCents, priceSource/basisSource.
- **Ledger**: One `postLedgerEntry` per buy and one per sell; gain posted once to `other_income`; cash derived from ledger (`accountBalanceCents`).

## Open findings for this stage

- `L-01` (see `findings-and-fixes.md`)
- `L-07` (see `findings-and-fixes.md`)
- `L-03` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `tools/registry/leases.ts#buy_land / #sell_land`, `parcel-transfers.ts#revaluedLandQuoteCents / #parcelMinimumDownPaymentCents`, `lease-engine.ts`. No dispatcher probe, live provider, `bun test` or full suite was run.
