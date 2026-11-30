# Stage 9 — Profit, invariants and repeatability — Waste duty

Verdict: **Partially functional**. All evidence **source-verified** unless noted.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Mass balance | Herd delta single fill authority; `storageDrawn` stamps prevent double Night drawdown (`manure-storage.ts:481-498,511,611`). | source-verified |
| Cash | Registration, haul, overflow and waste/inspection fines post once through `postLedgerEntry`; cash recomputed from ledger. | source-verified |
| Invariants | `assertStateInvariants` calls `assertManureStorageState` and `assertManureManagementPlanState`; storage caps hardcoded (M-05); filing invariant accepts storage-driven filings (M-02 fixed at `manure-invariants.ts:207`). | source-verified |
| Year boundary | Levels, herd snapshot, hauls, filings persist in `extendedSystems`; `haulsForYear` resets cap by year. | source-verified |
| NAV | Facilities condition-priced (`finance/household-night.ts:42-50`; `scoring-nav-helpers.ts:58-70`) — M-03 fixed. | source-verified |
| Economics | Technical support partial; economic viability **not established** — no fixed-seed 365-day run authorized, no profit claim. | source-verified (arithmetic) |

Findings: **M-05** (Low). Now fixed: **M-02**, **M-03** (see `findings-and-fixes.md`).

Anchors: `waste-system.ts#advanceWasteNightTick`; `manure-storage.ts#advanceManureStorageNight`; `invariants-extra.ts#assertManureStorageState`; `scoring-nav-helpers.ts#manureFacilityNavValueCents`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**; no profit claim from source alone.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — M-05/M-06 hardcoded caps and stale table premise**. Current authority/authorities: `scoring.ts#computeNav`, `no fixed-seed facility margin`. No dispatcher probe, live provider, `bun test` or full suite was run.
