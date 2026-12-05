# Findings and fixes — land expansion (source-verified)

## F11-01 Low — Rent renegotiation registered twice (STILL OPEN, confirmed)
- Evidence: `request_rent_renegotiation` (tools/registry/land-auctions.ts:582,
  domain leases, uses renegotiateLeaseRent + caller proposed rent clamped)
  and `negotiate_lease` (tools/registry/community.ts:1626, domain community,
  standing-discount only). Both append pending requests; no single-pending
  guard traced; two different pricing outcomes for same lease.
- Fix: keep one canonical tool (leases domain); make the other an alias
  delegating to the same handler (like creditAliasInvoke), and queue at most
  one pending request per lease (return existing pending id).
- Positive (proposed): request via canonical tool → one pending, decide →
  rent updated once in both installments + parcel.
- Negative (proposed): second request while pending → ALREADY_PENDING with
  first request id; alias tool returns same pending id.

## F11-02 Low — pledge/release collateral each registered twice (aliases)
- Evidence: `pledge_collateral`+`record_collateral_pledge`
  (finance-credit.ts:747,1339), `release_lien`+`record_lien_release`
  (:863,1351), shared handler via creditAliasInvoke — intentional but
  duplicates provider surface; prompt gate "exactly one registry entry" fails.
- Fix: document as aliases in tool.domains or drop alias entries.
- Positive/Negative (proposed): alias and canonical produce identical state;
  repeat pledge of same lot is idempotent.

## F11-03 Low — Prompt/lat symbol owner drift for lease notice helpers
- Evidence: `leaseNoticeRequiredDay`/`missedNoticeRecurrenceDay` live in
  `engine/lease-shared.ts:17,22` (leases.ts imports them), not
  `engine/leases.ts` as prompt §4 cites. `leaseRenews` is in leases.ts:21.
- Fix: update lat/prompt pointers to lease-shared.ts.
- Positive/Negative (proposed): lat locate resolves; no code change.

## Verified fixed (historical leads, not findings)
- Land-enterprise NAV double count: excluded from total in
  scoring.ts:assembleNav — fixed.
- Fixed finance Night order + lease structure/notice/termination live —
  source-verified (stages 4,7).
- `recordWarehouseReceipt/hasWarehouseReceipt`,
  `COLD_STORE_FLOOD_PROTECTION_FACTOR`, `emergencyMicroDistressReason` exist
  with live callers — prompt-note symbols verified.
