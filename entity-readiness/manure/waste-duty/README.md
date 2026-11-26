# Entity readiness audit — waste duty (`waste duty`, compliance)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** — missed collections, uncontained spills and dead-stock deadlines produce live notices and cash fines through two confirmed Night callers; but the 11 priced duty costs, notice-to-comply fine and pollution rider have no live callers, `get_waste_status` trusts a caller-supplied `collectionDay`, and every penalty notice lacks an enabling tool. Economic viability: **source-derived** 500¢/spill-unit base, 8,000¢ `manure_storage` duty cost (never charged) and inspection liability capped at available cash; no runtime probe.

## Persona and evidence basis

Persona: 365-day agent tracking the weekly collection cadence, containing/reporting spills, disposing of dead stock inside 24–72 h and answering a notice-to-comply before 14 days. Fixed seed: none. Ruleset: `standard`. Opening scenario: `extendedSystems.waste` optional/absent; collection duty uses `collect_waste collected:true` and spills via `record_spill`/`contain_spill`. Horizon: 365 days / 4 phases. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none). No runtime success claimed.

## Stage index

1. [Identity and registration](stage-01-identity-registration.md) · 2. [Daily generation and storage](stage-02-daily-generation-storage.md) · 3. [Hauling, composting, land return](stage-03-hauling-composting-land-return.md) · 4. [Compliance and deadlines](stage-04-compliance-deadlines.md) · 5. [Application gates and setbacks](stage-05-application-gates-setbacks.md) · 6. [Live path versus advisory](stage-06-live-path-advisory.md) · 7. [Observation and alerts](stage-07-observation-alerts.md) · 8. [Failure modes and recovery](stage-08-failure-modes-recovery.md) · 9. [Profit, invariants, repeatability](stage-09-profit-invariants-repeatability.md)
- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `get_waste_status`, `collect_waste`, `record_spill`, `contain_spill`, `get_spill_status` each once |
| Reachable | Partial | collection due uses caller `collectionDay` rather than state cadence (F-13); no scouting |
| Executed | Pass | two live Night callers: `lending-night.ts:166` and `automation.ts:262` |
| Effective | Partial | real notices + cash fines; priced duty costs/rider/notice fine uncalled (F-14, F-17) |
| Observable and recoverable | Partial | deadlines in status; no enabling tool on penalty notices (F-09) |
| Settled and durable | Partial | balanced fines postings + once-year markers; no NAV bucket (F-07) |
| Repeatable and economical | Partial | guards safe; duty costs never charged so compliance is under-priced |

## Top findings

- **F-14 [High]** `wasteDutyCostCents`/`wasteDutyTotalCents`, `noticeFineCents` and notice-deadline helpers have no production callers; the 11 duty costs never reach cash.
- **F-13 [Medium]** `get_waste_status` accepts caller `collectionDay`, diverging from the live `lastCollectionDay + 7` cadence; `collect_waste` trusts a `collected:true` attestation.
- **F-17 [Medium]** pollution rider is never active in the live inspection path (`riderActive` defaults false; `POLLUTION_RIDER_DEFAULT_CAP_CENTS = 0`).
- **F-09 [Medium]** `COLLECTION_MISSED`, `SPILL_PENALTY`, `COMMUNITY_COMPLAINT` notices have no enabling tool.
- **F-02 [Critical]** manure lot resale double-credits cash on the adjacent haul path.

## Nature note

Waste duty is **compliance state** (`extendedSystems.waste`), not a storage kind. The prompt's three-table identity claim is false: there is no `waste duty` in `MANURE_STORAGE_KINDS` or `MANURE_PROFILE_BANDS`; `WASTE_DUTY_REGULATIONS` has 11 kinds but they are regulation labels, not priced facility records.
