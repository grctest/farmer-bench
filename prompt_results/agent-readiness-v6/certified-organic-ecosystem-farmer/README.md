# Certified-organic + ecosystem-services farmer — agent-readiness v6 audit (re-run)

## Verdict

**Partially functional.** Certification, records/auto-log, premium settlement, ecosystem credits and program filings are exposed and wired into ledger/NAV. The headline multi-year `organic` premium is unreachable inside a 365-day run; only reduced-premium/short-transition profiles pay in-season (F09-01). **Technical support:** partial (1 open Medium; 2 prior findings resolved). **Economic viability:** **Not verifiable** — no authorized fixed-seed run; no claim of persona profitability.

## Audit basis (recorded persona parameters)

- Source-only re-derivation on 2026-11-28, HEAD `b22a8a34`.
- Seed `3`; ruleset `standard`; opening `default crop farm`; horizon `365 days (yearIndex 0)`.
- No `bun test`, full check chain, live model, or dispatcher probe (no operator authorization). Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads (all findings below). **committed-artifact** = `lat.md`/CHANGELOG/catalogs (dated, not runtime proof). **runtime-probed** = none. **historical** = earlier audit folders (leads only).

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Orientation | Exposed, reachable | source-verified | none |
| 2. Certification | Certified status unreachable for 3y `organic`; reduced tiers reachable | source-verified | F09-01 |
| 3. Records | Machine auto-log live; command helper intentionally unwired | source-verified | none (2 resolved) |
| 4. Certified sale | Premium gate state-derived across outlets | source-verified | none |
| 5. Ecosystem credits | Verify/settle/clawback/NAV wired | source-verified | none |
| 6. Programs and filings | Grants/FSA/CRP notices reach Night | source-verified | none |
| 7. Profit | Reconciliation mechanics live; premium horizon bound | source-verified | F09-01 |

## Now-fixed / resolved since prior audit

- **Night audit wired:** `auditCertificationsNight` is called by `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight:105` (source-verified).
- **Auto-log wired:** `recordCompletedWorkOrder` is called by `src/farmbench/engine/scheduler/index.ts:2077` (source-verified).
- **Doc drift resolved:** `lat.md/agent-readiness.md:99` now states both callers are live and `executeCommand` is intentionally unwired (committed-artifact).
- **New in-season certification:** `pollinator_friendly` transition changed 2→0 years (catalog commit `d65e9624`); does not change F09-01 (organic tier).

Full traces: `stage-1-orientation.md` … `stage-7-profit.md`, `findings-and-fixes.md`, `verification.md`.
