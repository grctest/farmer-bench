# Entity readiness audit — manure lagoon (`lagoon`, manure)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** — `lagoon` is a registerable, priced facility with live nightly fill/fine/cure, haul/compost/land-return and catalog-priced sale; but the advertised construction-review threshold is herd/CFO-derived, not lagoon-derived, facility mass is double-debited on application, the sell path can pay twice, and haul records never reset. Economic viability: **source-derived cash-negative at registration** (0.8¢/kg capacity, 18,000¢/overflow-night — the largest fine) expensed with no NAV asset; no runtime probe.

## Persona and evidence basis

Persona: 365-day agent registering one `lagoon`, tracking fill and due dates, hauling/composting, returning nutrients and paying fees/fines. Fixed seed: none (no dispatcher probe). Ruleset: `standard`. Opening scenario: `manureStorage` seam optional/absent, so `manage_manure action:register kind:lagoon` is the enabling step. Horizon: 365 days / 4 phases. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none). No runtime success claimed.

## Stage index

1. [Stage 01 — Identity and registration](stage-01-identity-registration.md)
2. [Stage 02 — Daily generation and storage dynamics](stage-02-daily-generation-storage.md)
3. [Stage 03 — Hauling, composting and land return](stage-03-hauling-composting-land-return.md)
4. [Stage 04 — Compliance and deadlines](stage-04-compliance-deadlines.md)
5. [Stage 05 — Application gates and setbacks](stage-05-application-gates-setbacks.md)
6. [Stage 06 — Live path versus advisory](stage-06-live-path-advisory.md)
7. [Stage 07 — Observation and alerts](stage-07-observation-alerts.md)
8. [Stage 08 — Failure modes and recovery](stage-08-failure-modes-recovery.md)
9. [Stage 09 — Profit, invariants and repeatability](stage-09-profit-invariants-repeatability.md)
- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | one `manage_manure`, `apply_manure`, `sell_bulk_lot`, `get_mmp_status`, `get_waste_status` entry each; closed schemas cover aliases |
| Reachable | Partial | cash + M/A/E registration; no scouting surface; 1,000 AU review excludes lagoon capacity (F-01) |
| Executed | Pass | dispatcher → handler → engine; Night caller `finance-system.ts:147` |
| Effective | Partial | state-derived fine and soil effects real; double facility drawdown (F-03) and double sale (F-02) |
| Observable and recoverable | Partial | fill/cured alerts only; penalty notices have no enabling tool (F-09) |
| Settled and durable | Partial | balanced postings survive tick; no NAV bucket (F-07); haul cap never resets (F-08) |
| Repeatable and economical | Partial | guards fail safely; second season blocked after 24 hauls; registration is pure expense |

## Top findings

- **F-02 [Critical]** `sell_bulk_lot` re-credits cash for a lot already paid at `haulManure sell:true`.
- **F-01 [High]** `registerManureFacility('lagoon',…)` has no path to `CONSTRUCTION_REVIEW_AU_THRESHOLD` or MMP status.
- **F-03 [High]** `applyManure` draws facility mass synchronously and `advanceManureStorageNight#appliedTodayKg` draws it again.
- **F-04 [Medium]** setback/winter gates are efficacy+lottery penalties, and the variance/mitigation flags are caller-supplied.
- **F-11 [Medium]** `manureReconciliation`, `manureStorageSafe`, `mmpCadenceView` have no production callers.

## Nature note

`lagoon` is a **facility** in `MANURE_STORAGE_KINDS` (18,000¢ overflow fine = largest, 0.8¢/kg capacity). MMP and waste duty are **compliance state**; `MANURE_PROFILE_BANDS` holds four species profiles only. The prompt's three-table identity claim is false for two tables and is recorded as a finding rather than silently corrected.
