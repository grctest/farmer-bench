# Stage 9 — Profit, invariants and repeatability — MMP compliance

Verdict: **Partially functional**. All evidence **source-verified** unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Mass balance | Herd delta is the single fill authority; synchronous draws stamped `storageDrawn` so Night drawdown cannot double-debit (`manure-storage.ts:481-498,511,611`). | source-verified |
| Cash | Registration, haul, overflow, MMP and waste fines post once through `postLedgerEntry`; `finance.cashCents` recomputed from the ledger. | source-verified |
| Invariants | `assertStateInvariants` calls `assertManureStorageState` and `assertManureManagementPlanState`; storage caps are hardcoded (M-05); filing invariant now accepts storage-driven filings (M-02 fixed at `manure-invariants.ts:207`). | source-verified |
| Year boundary | Facility level, herd snapshot, hauls and filings persist in `extendedSystems`; `haulsForYear` resets the seasonal cap by `yearIndex`. | source-verified |
| NAV | Facilities are condition-priced (`finance/household-night.ts:42-50`; `scoring-nav-helpers.ts:58-70`) — prior no-wear premise (M-03) is fixed. Filing fee remains a retained-window liability (`scoring-nav-helpers.ts:81-91`). | source-verified |
| Economics | Technical support: partial. Economic viability: **not established** — facility cost, freight, fees and fines are source-derived, but no fixed-seed 365-day run was authorized. | source-verified (arithmetic) |

## Findings touching this stage

- **M-05 (Low, open)** — hardcoded invariant caps (`invariants-extra.ts:1132-1137`).

### Now fixed

- **M-02 (Medium)**, **M-03 (Medium)** — no longer reproduce (see `findings-and-fixes.md`).

## Source anchors

`manure-storage.ts#advanceManureStorageNight`, `#manureReconciliation`; `manure-invariants.ts#assertManureManagementPlanState`; `invariants-extra.ts#assertManureStorageState`; `scoring-nav-helpers.ts#manureFacilityNavValueCents`.

Persona/evidence: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**; no profit claim from source alone.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — M-05/M-06 hardcoded caps and stale table premise**. Current authority/authorities: `scoring.ts#computeNav`, `no fixed-seed facility margin`. No dispatcher probe, live provider, `bun test` or full suite was run.
