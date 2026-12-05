# Verification — flex/crop-share farmer (80)

Method: prompt + §1 lat (`land-water.md` Leases/Parcels/Reconsidered, `finance.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-plumbing.md`) + `README.md`/`CHANGELOG.md` head; source-first grep/read trace. No bash/tests/lint/typecheck/lat/providers. `lat_locate` no matches ⇒ direct reads.

## Source-verified
- Symbols/callers: `createLeaseAgreement`, `payableLeaseInstallmentCents`, `leaseRentDueToday`, `cropShareSettlement`, `leaseStructureSettlement`, `flexLeaseRentCents`, `settleDueCropShare`, `renewLeasesOnNoticeDay`, `decideRentRenegotiationForState`, `expireRentRenegotiationsForState` (definition only — no caller, grep), `leaseRenews`/`cropShareSettlementCents` wrappers (`leases.ts:21-45`), `leaseInstallments`/`missedNoticeRecurrenceDay` (`lease-shared.ts`), `flexLeaseRentWithTriggerCents`/`cropShareFiftyFiftyCents`/`grazingLeaseCents` (`parcel-transfers.ts:160-259+`), `acreageReportKey` year/crop/acres/day (`programs.ts:895-944`).
- Night wiring: `leaseRentNight` (`finance-system.ts:182`), `settleDueCropShare`+`renewLeasesOnNoticeDay` (`lending-night.ts:143-144`) inside `settlementSweepsNight` (`finance-system.ts:197`).
- Registry/schemas: `leasesToolEntries` (orders 28–31), `landAuctionsToolEntries` (107–108.5), `REQUIRED_TOOL_ARGS` lease groups (`registry.ts:307-324`), generated-vs-hand schemas (`registry.ts:584-636`), `availableToolsForState` (`:745-764`).
- Invariants: leaseId/parcel/pastureField uniqueness + installment sums (`invariants.ts:1311-1372`); scoring lease liability (`scoring.ts:1245-1269`).

## Committed-artifact / historical
- `CHANGELOG.md` head (v6 remediation claims) treated as leads only; every load-bearing claim above re-derived in current `src/`.

## Runtime-probed
- None (no probe authorized). Dispatcher success, Night sequencing in a live run, and the duplicate-id brick's exact tick of failure are **not claimed as observed** — the brick is source-derived (handler returns OK state; invariant throws on next sweep).

## Not verified
- Minified fallback-schema JSON contents (one-line file) — findings rest on visible handler/registry code.
- Catalog parcel/auction contents (out of scope to read/modify catalogs in this audit; handler logic verified).
