# Entity readiness audit — compost windrow (`compost windrow`, manure)

## Overall verdict

**Partially functional.** Technical support: **Partially functional** — windrows are registered as records under a host facility, turned/cured through live handlers and Night mutation, and applied through `applySoilAmendment` into real field state and cash; but a windrow is **not** a `MANURE_STORAGE_KINDS` kind, has no priced turn/cure labour, bypasses setback/winter gates on application, and its nutrient value is hardcoded to the beef profile. Economic viability: **source-derived** — zero build/turn cost and 4,200¢/acre amendment charge; no compost-windrow-specific margin measured, no runtime probe.

## Persona and evidence basis

Persona: 365-day agent registering a host pit/lagoon/stockpile, building a windrow, turning it three times ≥7 days apart, waiting 60 days for cure, then applying finished compost to a field. Fixed seed: none. Ruleset: `standard`. Opening scenario: `manureStorage` absent; a facility must be registered before `manage_manure action:pile`. Horizon: 365 days / 4 phases (3 turns + 60-day cure is reachable at ~day 60). Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed** (none). No runtime success claimed.

## Stage index

1. [Identity and registration](stage-01-identity-registration.md) · 2. [Daily generation and storage](stage-02-daily-generation-storage.md) · 3. [Hauling, composting, land return](stage-03-hauling-composting-land-return.md) · 4. [Compliance and deadlines](stage-04-compliance-deadlines.md) · 5. [Application gates and setbacks](stage-05-application-gates-setbacks.md) · 6. [Live path versus advisory](stage-06-live-path-advisory.md) · 7. [Observation and alerts](stage-07-observation-alerts.md) · 8. [Failure modes and recovery](stage-08-failure-modes-recovery.md) · 9. [Profit, invariants, repeatability](stage-09-profit-invariants-repeatability.md)
- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Results by gate

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `manage_manure` single entry carries `pile`/`turn`/`apply`; `apply_manure` separate |
| Reachable | Partial | requires host facility + feedstock; no windrow in `MANURE_STORAGE_KINDS`, no scouting |
| Executed | Pass | dispatcher → handler → engine; Night cure at `finance-system.ts:147` |
| Effective | Partial | real soil/cash effects; gates bypassed on `apply`, hardcoded species (F-12) |
| Observable and recoverable | Partial | cured alert only; no turn-due/cure-due alert |
| Settled and durable | Partial | balanced amendment posting; windrows absent from NAV; caps hardcoded |
| Repeatable and economical | Partial | a second windrow can be built; zero labour cost and no compost-specific economics |

## Top findings

- **F-12 [High]** `applyFinishedCompost` bypasses `manureSetbackCheck`/winter rules and hardcodes `beef_cow_calf`.
- **F-06 [High]** no `compost windrow` row in `MANURE_STORAGE_KINDS`/`MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS`; no turn/cure labour priced.
- **F-02 [Critical]** if finished compost is ever sold via the manure lot route, cash can be paid twice.
- **F-09 [Medium]** no turn-due/cure-due alert; penalty notices unmapped.
- **F-11 [Medium]** `manureReconciliation`/`manureStorageSafe`/`mmpCadenceView` uncalled.

## Nature note

A compost windrow is a **process record** (`CompostWindrowRecord` with `facilityId`), not a priced storage kind and not compliance state. The prompt's three-table identity claim is false; it is recorded as a finding rather than silently corrected.
