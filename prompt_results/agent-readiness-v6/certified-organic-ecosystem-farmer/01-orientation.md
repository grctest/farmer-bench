# 01 Orientation — certified organic / ecosystem

**Stage verdict: Partially functional (source-verified).** Runtime not re-probed.

| Tool | Registration | What the agent can see | Gaps | Evidence |
|---|---|---|---|---|
| `get_certifications` | `certification.ts#certificationToolEntries` order 77, phase `*`, readOnly | Per program: transitionYears, premiumPct, `premiumCarryoverOnly`/`reachableThisRun` via `certificationUnreachableThisRun`, fee/acre, auditProbabilityPct, annualRecordRequirement, eligibleCrops. Per application: derived `certificationStatus`, `certificationDaysRemaining`, `expectedRecords`, `recordsComplete`, audit history, seeded `auditSchedule` (bookable:false), enablingTool `log_certification_record` when incomplete | `unreachableThisRun` is computed from the *definition+clock*, not the application's own start — a mid-run application for a 1yr program reads differently per day; acceptable, disclosed | source-verified |
| `get_records_status` | `records.ts#recordsToolEntries` order 99.2, `*` | `operationsLogCoverage`, last 20 entries, `recordsDue` (≤50 by limit) | Entries slice shows ids the agent filed vs machine-filed (`filedByAgent`) — visible if agent reads closely | source-verified |
| `get_ecosystem_markets` | `advanced-systems.ts#advancedSystemsToolEntries` (~255) | Programs + records with NAV (`ecosystemNavCents`) and pending clawback (`ecosystemPendingClawbackCents`) per record (lines 271-275) | No stacking-conflict preview for a *prospective* enrolment found in this read (conflict surfaces at season-enrol/verify time) | source-verified |
| `get_upcoming_obligations` | finance tools (`finance.ts` family) | Payable wall incl. loan/lease/premium/tax items via `obligations-night.ts#upcomingObligationItems`; lat finance.md confirms same items feed `Observation.cashFlow` | Certification reinstatement fees / ecosystem clawbacks are event-driven, not scheduled — not in wall until triggered | source-verified (lat + symbols) |
| `get_observation` | `buildObservation` | Deadlines (60d horizon incl. certification dates per lat tools.md), alerts incl. operations-log gaps, opportunities with enabling tools | Records-due alerts (`operationsLogAlerts`) carry no `enablingTool` in the alert object itself (message-only; tail inference may add one from `/call …/` regex — the message has no "call X" text) | source-verified; Low friction |
| `get_profit_levers` | `profit-levers.ts#profitLeversToolEntries` | Revenue/cost levers with prerequisite tools; certification/PPE lever added (lat compliance-trade) | Premium values shown are catalog estimates; settled premium is prorated (stage 04, F09-02) — lever readout does not disclose proration | source-verified |

## Gates
- **Observable:** transition days, unreachable flags, record gaps, credit status, deadlines and enabling tools are all published — stage passes discovery except prospective stacking preview and records-alert enabling tool.
- **No hidden truth published:** audit schedule is seeded with `bookable:false`; draws use run seed via `certificationAuditFires`.
