# Findings and fixes — land expansion leasing farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F11-01 — Low — Rent renegotiation is exposed twice: `negotiate_lease` (`community

**Finding (source-verified).** Rent renegotiation is exposed twice: `negotiate_lease` (`community.ts:1431`, domain community) and `request_rent_renegotiation` (`land-auctions.ts:582`, domain leases) both append a pending `RentRenegotiationState` to the same `state.landAuctions.renegotiations` array with different id prefixes (`RENEG-COMMUNITY-…` vs `RENEG-…`), and neither checks for an existing pending request on the same lease. A provider sees two names for one capability and can stack two pending requests on one lease. Reproduces at HEAD `b170eff` (direct read).

**Fix.** Keep one public name (`request_rent_renegotiation`) and alias the other in `exportToolSchemas`, or add a per-lease pending-request guard in both handlers so a second request returns `REQUEST_PENDING` with the existing request id.

**Positive regression scenario (proposed).** Call the canonical tool once and assert one pending request with a decision deadline.

**Negative regression scenario (proposed).** Call both names for the same lease and assert the second is refused or resolves the first instead of appending a duplicate.

## Resolved since the prior audit

- **Lease structure/rent/notice/termination seams resolved** — `leases.ts#createLeaseAgreement`, `leaseNoticeRequiredDay`, `settleDueCropShare` live at current source.

- **Machinery/operations tools resolved** — contractor market, automation service and power status wired.

- **Finance Night order resolved** — interest, rent, tax, machinery lease, sweeps and covenants (`finance-system.ts#createFinanceSystem`).

- **Land-enterprise NAV double count resolved** — `scoring.ts#navCore` excludes `landEnterprise`/`leaseRent` from `total`; automation service/power and credit-default consequences wired.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. Changed files: `src/farmbench/engine/lender.ts`, `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/tools/registry/leases.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
