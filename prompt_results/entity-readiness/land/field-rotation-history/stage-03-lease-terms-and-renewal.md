# Stage 03 — Lease terms and renewal

**Stage verdict:** Live and non-destructive (**source-verified**); dated "dead helper" premise resolved.

| Claim | Source | Evidence |
| --- | --- | --- |
| `LEASE_NOTICE_DAY = 185`, `LEASE_INSTALLMENT_DAYS = [1,215]` | `lease-engine.ts:27,30` | source-verified |
| Notice / missed-notice helpers live | `lease-engine.ts:1197,1244` via `lease-shared.ts` | source-verified |
| `settleDueCropShare`/`renewLeasesOnNoticeDay` nightly | `finance/lending-night.ts:128-129` | source-verified |
| `expireRentRenegotiations` (14-day expiry) live | `financial-lifecycle.ts:343`; `lease-engine.ts:1419` | source-verified |
| `request_rent_renegotiation` exposed | `tools/registry/land-auctions.ts:582` | source-verified |
| Formerly-dead crop-share/termination helpers live | `tools/registry/leases.ts:1383,1598,1612` | source-verified |

**Trace:** `TOOL_REGISTRY` → `bid_on_land_auction`/`request_rent_renegotiation` → `lease-engine.ts` → nightly `lending-night.ts` → ledger → `assertStateInvariants`. Missed notice is a real dated rollover with an actionable renegotiation tool, not a silent renewal.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `tools/registry/leases.ts#buy_land / #sell_land`, `parcel-transfers.ts#revaluedLandQuoteCents / #parcelMinimumDownPaymentCents`, `lease-engine.ts`. No dispatcher probe, live provider, `bun test` or full suite was run.
