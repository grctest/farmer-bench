# Stage — Lease terms and renewal — CRP-ready strip 35 — Fully functional

Audited against current `src/` for entity `crp_ready_strip_35`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| NOTICE_DAY=185, INSTALLMENTS=[1,215] | SV | `lease-engine.ts:27,30` | PASS |
| createLeaseAgreement / splitLeaseRent / flexLeaseRent live | SV | `lease-engine.ts; parcel-transfers.ts#flexLeaseRentWithTriggerCents` | PASS |
| Crop share and structure settlement live | SV | `leases.ts#cropShareSettlementCents → registry/leases.ts:1363` | PASS (FIXED) |
| Renewal + missed notice + renegotiation live | SV | `lease-engine.ts:1193,1240,1358; land-auctions.ts:582; financial-lifecycle.ts:343` | PASS (FIXED) |
| 14-day pending→expired transition | SV | `lease-engine.ts#expireRentRenegotiations` | PASS — not dead/advisory |

## Complete trace

- **Tool**: `request_rent_renegotiation` (registry/land-auctions.ts:582) plus lease actions in registry/leases.ts.
- **Schema**: parcelId and rent/notice arguments admitted; pending requests carry a 14-day deadline.
- **Availability**: Available when a lease exists; notice day and installment days gate the deadline in `availableToolsForState`.
- **Handler**: `renewLeasesOnNoticeDay` and missed-notice rollover in lease-engine.ts; `expireRentRenegotiations` transitions pending→expired via financial-lifecycle.ts:343.
- **Mutation**: Lease agreements and scheduled rent installments mutate on notice/renewal; failed notice is a real deadline loss with `request_rent_renegotiation` as the enabling tool.
- **Night**: `settleDueCropShare`/`renewLeasesOnNoticeDay` called from lending-night.ts:128-129; rent settlement from financial-lifecycle.ts.
- **State**: Lease agreement state and scheduled items persist; id uniqueness checked by invariants.
- **Observation**: Deadline and next enabling tool disclosed through alerts built by observe-alerts.ts/observe.ts.
- **Ledger**: Rent installments and crop-share settlement post cash once per due day through the Night settlement path.

## Open findings for this stage

- `L-02` (see `findings-and-fixes.md`)
- `L-01` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `tools/registry/leases.ts#buy_land / #sell_land`, `parcel-transfers.ts#revaluedLandQuoteCents / #parcelMinimumDownPaymentCents`, `lease-engine.ts`. No dispatcher probe, live provider, `bun test` or full suite was run.
