# Entity readiness audit — manure pit (`pit`, manure)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** — a priced, bounded `pit` facility is registerable through `manage_manure`, nightly fill/fine/cure mutation is live in `finance-system.ts`, and haul/apply post real cash and soil state; but facility registration is decoupled from MMP compliance, `apply_manure` double-debits facility mass, the sell path can pay twice, and haul records never reset across years. Economic viability: **source-derived cash-negative at registration** (1.2¢/kg capacity, the highest cost band, expensed to `storage` with no NAV asset); no fixed-seed season was probed and no runtime success is claimed.

## Persona and evidence basis

Persona: a 365-day agent that registers one `pit`, tracks fill level and overflow notices, hauls/sells or composts, applies nutrients to land and pays compliance fees. Fixed seed: none — no dispatcher probe executed. Ruleset: `standard`. Opening scenario: `extendedSystems.manureStorage` is optional and canonically absent, so `manage_manure action:register kind:pit` is the enabling step; opening cash covers a modest capacity. Horizon: 365 days / 4 phases. Labels: **source-verified** (current `src/farmbench`), **committed-artifact** (`lat.md`, README, CHANGELOG), **historical** (prior audits, not used for status), **runtime-probed** (none). All material claims below are source-verified unless marked otherwise.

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
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `manage_manure`, `apply_manure`, `sell_bulk_lot`, `get_mmp_status`, `get_waste_status`, `get_manure_applications` each once; closed schemas include all handler aliases |
| Reachable | Partial | registration needs cash and M/A/E phase; no scouting surface publishes the facility; MMP gates exclude it (F-01) |
| Executed | Pass | dispatcher validates → normalizes → invokes handler → engine mutation; Night caller present at `finance-system.ts:147` |
| Effective | Partial | fill/fine/soil cash real; application double-draws facility mass (F-03); sale double-pays (F-02) |
| Observable and recoverable | Partial | `manureAlerts` live but only fill/cured; MMP/waste notices have no enabling tool (F-09) |
| Settled and durable | Partial | balanced ledger postings and invariants survive tick; facilities absent from NAV (F-07); hauls never reset (F-08) |
| Repeatable and economical | Partial | guard paths fail with registered codes; second-year haul cap exhausted after 24 records; registration is a pure cash expense |

## Top findings

- **F-01 [High]** `registerManureFacility` never writes compliance state; `manureManagementStatus` never reads `manureStorage` — the advertised pit→MMP gate does not exist.
- **F-02 [Critical]** `haulManure(sell:true)` already credits cash and mints a lot; `sell_bulk_lot` credits cash again without a cost-basis posting.
- **F-03 [High]** `applyManure` draws facility mass once synchronously and again via `advanceManureStorageNight#appliedTodayKg`.
- **F-09 [Medium]** `manureAlerts` publishes no due dates/fines and `noticeEnablingTool` maps no manure/waste notice codes.
- **F-11 [Medium]** `manureReconciliation` and `manureStorageSafe` have no production callers; `mmpCadenceView` is only self-referential.

## Nature note

`pit` is a **facility** in `MANURE_STORAGE_KINDS` (source-verified: 12,000¢ overflow fine, 1.2¢/kg capacity cost). `manure management plan` and `waste duty` are **compliance state**, not storage kinds, and `MANURE_PROFILE_BANDS` contains only four species nutrient profiles — the prompt's three-table claim is false for two tables (recorded as a finding, not silently corrected).
