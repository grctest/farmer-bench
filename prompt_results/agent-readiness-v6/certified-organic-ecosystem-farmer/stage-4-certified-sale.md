# Stage 4 - Certified sale

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | sale outlets in `markets.ts`, `markets-tool-sell-spot.ts`, `market-channels.ts`, `markets-specialty.ts`, `logistics.ts`, `livestock-sales.ts` | source-verified |
| Reachable | Pass | each outlet resolves the lot and gates saleability before pricing | source-verified |
| Executed | Pass | `resolveCertificationSale` invoked by every crop outlet | source-verified |
| Effective | Pass | premium only with `requireRecords: true`; caller price is multiplied, not replaced (`markets-tool-sell-spot.ts:671`) | source-verified |
| Observable/recoverable | Pass | `premiumWithheldReason` and `CERTIFICATION_PREMIUM_WITHHELD` notice (`certifications.ts:1087-1110`) | source-verified |
| Settled/durable | Pass | premium folded into the single settlement posting per outlet | source-verified |
| Repeatable | Pass | per-sale resolution | source-verified |

## Trace

- **Tool/schema:** `sell_spot`, `sell_direct`, `sell_product`, `settle_elevator`, specialty settlement, livestock sale, channel sale.
- **Registration/availability:** each outlet's own registry entry; `TOOL_REGISTRY` single entry per name.
- **Handler:** outlet handlers.
- **Engine mutation:** `resolveCertificationSale` (`certifications.ts:965-1129`) runs the seeded audit for every active claim with incomplete records, suspends caught claims and posts fines; `premiumPct` comes from `certificationPremiumPct(..., requireRecords: true)`.
- **Scheduler/Night:** audit also runs nightly via `auditCertificationsNight`.
- **Persisted state/invariants:** suspension fields, `lastAuditPassed`, violations, notices.
- **Observation/alert:** withheld-premium notice; `recordsIncompleteApplicationIds`.
- **Ledger/NAV:** premium applied to the outlet's payable; fraud fine posted by `settleCertificationFraudFines` (`certifications.ts:592`).
- **Source symbols:** `src/farmbench/engine/certifications.ts#resolveCertificationSale`, `#certificationRecordsComplete`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/compliance.ts#sweepComplianceFilings`, `#auditComplianceFilings`.
- **Evidence class:** source-verified.

## Parity check

All six `resolveCertificationSale` call sites pass `saleUnits` (`markets.ts:793`, `markets-tool-sell-spot.ts:394`, `market-channels.ts:1088`, `markets-specialty.ts:1763`, `logistics.ts:1818`, `livestock-sales.ts:806`), so the acreage proration is consistent. Only `market-channels.ts:1091` passes an outlet certification value; this is correct because `local_csa` is gated to channels that declare `requires_certification` (`certifications.ts:243-251,512-519`). No outlet was found that pays a premium on a caller-supplied price.

The certified-sale stage is **fully functional** at the source level.
