# Certified-organic + ecosystem-services farmer — agent-readiness v6 audit (re-run)

## Verdict

**Overall verdict: Partially functional. Certification/credit wiring is live; the one-season organic premium is unreachable. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.

## Audit basis (recorded persona parameters)

- Source-only re-derivation from direct reads of `src/` and `lat.md/` at current HEAD `b170effb` (2026-11-28); prior folder authored at `b22a8a34`, source advanced through five commits. Every finding/status re-opened at current HEAD.
- Seed `3`; ruleset `standard`; opening `default crop farm`; horizon `365 days (yearIndex 0)` — recorded parameters only; no season executed.
- No `bun test`, full check chain, live model, or dispatcher probe (no operator authorization). Runtime behavior **not re-probed**.

## Evidence classes

**source-verified** = direct current-source reads. **committed-artifact** = `lat.md`/CHANGELOG/catalogs (dated, not runtime proof). **runtime-probed** = none. **historical** = earlier audit folders (leads only).

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Orientation | Exposed/reachable; premium horizon disclosed | source-verified | none (F09-01 visible) |
| 2. Certification | 3y organic unreachable; reduced tiers reachable | source-verified | F09-01 |
| 3. Records | Auto-log and Night audit live; command helper intentionally unwired | source-verified | none (4 resolved) |
| 4. Certified sale | Premium state-derived across outlets | source-verified | none |
| 5. Ecosystem credits | Verify/settle/clawback/NAV wired | source-verified | none (cross-lens F101) |
| 6. Programs and filings | Grants/FSA/CRP reach Night | source-verified | none |
| 7. Profit | Reconciliation live; premium horizon bound | source-verified | F09-01 |

## Open finding

- **F09-01 (Medium)** — the catalog's 3-year `organic` (18% premium) cannot pay within 365 days; reachable tiers are `organic_transitional` (0y/9%) and `pollinator_friendly` (0y/6%).

## Now-fixed / resolved since prior audit (source-verified + committed-artifact)

- **Night audit wired:** `auditCertificationsNight` called by `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight:132` (re-verified at current HEAD).
- **Auto-log wired:** `recordCompletedWorkOrder` called by `src/farmbench/engine/scheduler/index.ts:2090` (re-verified).
- **`executeCommand` path:** `@intentional-unwired` marker at `commands.ts:1` and `lat.md/agent-readiness.md` documentation — resolved as intentional, not a defect.
- **Doc drift resolved:** `lat.md/agent-readiness.md` names both live callers (committed-artifact).
- **`pollinator_friendly` 0y/6%** confirmed in current catalog (previously 2y); does not change F09-01 (multi-year organic tier).

Full traces: `stage-1-orientation.md` … `stage-7-profit.md`, `findings-and-fixes.md`, `verification.md`.

## Renewal (current source, 2026-11-30)

**Core gaps:** 1 open finding — F09-01 Medium. All prior certification-wiring gaps resolved; re-check the current catalog before re-reporting.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
