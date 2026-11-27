# Entity readiness audit — manure stockpile (`stockpile`, manure)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** — a registerable, priced `stockpile` with live nightly fill/fine/cure, haul/sell/compost and gated direct land return; but the facility is decoupled from compliance state, direct application double-debits its mass, the lot sale can pay twice, and haul records never reset. Economic viability: **source-derived cash-negative at registration** (0.4¢/kg, the cheapest capacity; 8,000¢ overflow fine, the smallest) with no NAV asset; no runtime probe.

## Persona and evidence basis

Persona: 365-day agent registering one `stockpile`, tracking mass and due dates, hauling/composting, field-spreading with setback/winter compliance. Fixed seed: none. Ruleset: `standard`. Opening scenario: `manureStorage` optional/absent; `manage_manure action:register kind:stockpile` is enabling. Horizon: 365 days / 4 phases. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none). No runtime success claimed.

## Stage index

1. [Identity and registration](stage-01-identity-registration.md) · 2. [Daily generation and storage](stage-02-daily-generation-storage.md) · 3. [Hauling, composting, land return](stage-03-hauling-composting-land-return.md) · 4. [Compliance and deadlines](stage-04-compliance-deadlines.md) · 5. [Application gates and setbacks](stage-05-application-gates-setbacks.md) · 6. [Live path versus advisory](stage-06-live-path-advisory.md) · 7. [Observation and alerts](stage-07-observation-alerts.md) · 8. [Failure modes and recovery](stage-08-failure-modes-recovery.md) · 9. [Profit, invariants, repeatability](stage-09-profit-invariants-repeatability.md)
- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `manage_manure`, `apply_manure`, `sell_bulk_lot`, `get_mmp_status`, `get_waste_status` each once |
| Reachable | Partial | cash + M/A/E; no scouting; compliance gates exclude storage facilities (F-01) |
| Executed | Pass | dispatcher → handler → engine; Night caller `finance-system.ts:147` |
| Effective | Partial | real cash/soil effects; double mass drawdown (F-03) and double sale (F-02) |
| Observable and recoverable | Partial | fill/cured alerts only; penalty notices unmapped (F-09) |
| Settled and durable | Partial | balanced postings; no NAV bucket (F-07); haul cap never resets (F-08) |
| Repeatable and economical | Partial | guards safe; year-two haul blocked after 24; registration pure expense |

## Top findings

- **F-02 [Critical]** `sell_bulk_lot` re-credits cash for a lot already paid at haul-sell.
- **F-03 [High]** application draws the facility twice (synchronous + Night `appliedTodayKg`).
- **F-01 [High]** `registerManureFacility` writes no compliance state; no setback/deadline keyed to a stockpile.
- **F-04 [Medium]** winter/setback rules are advisory and caller-overridable.
- **F-11 [Medium]** reconciliation/safety/cadence helpers have no live callers.

## Nature note

`stockpile` is a **facility** in `MANURE_STORAGE_KINDS` (8,000¢ fine = smallest; 0.4¢/kg = cheapest capacity). MMP and waste duty are **compliance state**; `MANURE_PROFILE_BANDS` has four species profiles only. The three-table identity claim is false for two tables and is recorded, not corrected.
