# Stage 1 — Orientation

## Verdict

**Fully functional** for discovery/disclosure (source-verified): the status tool
publishes the full enrollment rows, cycles, alerts, bands (valid kinds, payment
per acre, cropping restriction, duty dates, clawback share), clawback previews
and per-field croppable acreage. `get_observation` carries the same view under
`observation.v6.landEnterprise`, and `get_profit_levers` advertises the
`land_enterprise` lever with `tool: enroll_land_enterprise`.

Caveats: the status `croppableAcres` is not enforced at planting (CF-01), the
published `paymentDueDay` is dead (CF-06), and the breach notice's enabling tool
is wrong (CF-07).

## Evidence matrix

| Gate | Tool / action + schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted / invariant | Observation / ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Kind + band discovery | `get_land_enterprise_status`, schema props include `enterpriseId`, `yearIndex`, `fromDay`/`toDay`, paging; `readOnly:true` | `land-enterprises.ts` order 160; `domain:'operations'`, `phase:'*'`; no phase/domain prerequisite | `landEnterpriseStatusView(state)` (pure) | — | reads `extendedSystems.landEnterprises` | `bands` = `publishedLandEnterpriseBands()`; `validKinds`; `clawbackPreviews`; `enrolledAcresByField` | `landEnterpriseStatusView`, `publishedLandEnterpriseBands` | source-verified |
| Active enrollments + alerts | same call | same | `landEnterpriseAlerts(state)` returns full rows (not counts) | — | reads enrollments + duties | alert ids `land:<id>` (low), `land-duty:<id>:<code>` (medium/high with `enablingTool:'honour_land_enterprise_duty'`) | `landEnterpriseAlerts` | source-verified |
| Observation view | `get_observation` | `observe.ts#buildObservation` → `v6ObservationViews` | `landEnterpriseStatusView(state)` at `observe.ts:837` | — | — | `observation.v6.landEnterprise` (full object) at `observe.ts:954` | `buildObservation`, `v6ObservationViews` | source-verified |
| Alert fan-in | `get_observation` alerts | `observe-views.ts:7620` spreads `landEnterpriseAlerts` | — | — | — | alerts enter `selectPromptAlerts` severity ranking; medium duty rows carry `honour_land_enterprise_duty` | `observe-views.ts`, `selectPromptAlerts` | source-verified |
| Profit lever | `get_profit_levers` | `profit-opportunities.ts:216` `id:'land_enterprise'`, `tool:'enroll_land_enterprise'`; `opportunityAvailable` requires `fields.length>0` | pure | — | — | relevance 30 when a plantable field exists, 25 when an enrollment is active; validated against registry | `landEnterpriseOpportunityRelevance` (`land-enterprises.ts:833`), `visibleProfitOpportunities` | source-verified |

## Trace

1. `TOOL_REGISTRY` contains four land-enterprise entries, sorted at orders
   158 (`enroll_land_enterprise`), 159 (`terminate_land_enterprise`), 159.5
   (`honour_land_enterprise_duty`) and 160 (`get_land_enterprise_status`);
   `landEnterpriseToolEntries` is spread once (`registry.ts:163`). The registry
   throws on duplicate names at construction (`registry.ts:948-955`), and
   static introspection found exactly one provider-visible entry per name.
2. `get_land_enterprise_status` is `readOnly:true`, `domain:'operations'`,
   `phase:'*'`, so `availableToolsForState` returns it in every phase with no
   state prerequisite (no `prerequisite`/`available` predicate on the entry).
3. `enroll_land_enterprise`, `terminate_land_enterprise` and
   `honour_land_enterprise_duty` declare `phase:'M/A/E'`, which
   `isToolAvailableInPhase` expands through `PHASE_CODES`; they are unavailable
   at night.
4. `publishedLandEnterpriseBands()` returns exactly two entries:
   - `conservation_easement`: 6,500 c/ac/yr, `restrictsCropping:true`,
     `dutyDueDay:120`, `paymentDueDay:30`, account `gov_payments`;
   - `hunting_lease`: 2,500 c/ac/yr, `restrictsCropping:false`,
     `dutyDueDay:90`, `paymentDueDay:60`, account `other_income`.
   Both carry `earlyExitClawbackShare: 0.2` and `paymentAuthority:'enrollment'`.
5. `landEnterpriseStatusView` publishes active enrollments (with enrolled acres,
   payment, due day, duties), completed `cycles`, full alerts, bands, valid kinds,
   clawback previews (`round(annualPaymentCents * 0.2)`), and
   `enrolledAcresByField` (`croppableAcres = field.acres - field.enrolledAcres`).

## Gaps

- **CF-01 (High, referenced)**: `enrolledAcresByField.croppableAcres` is a
  derived read with no planting-side enforcement for partial enrollment.
- **CF-06 (Low)**: `paymentDueDay` is surfaced on every band and enrollment but
  never consumed; payment posts immediately at enrollment.
- **CF-07 (Low)**: `LAND_ENTERPRISE_BREACH` maps to
  `enablingTool: 'enroll_land_enterprise'` in
  `observe-alerts.ts:5645` even though the enrollment is still active and the
  breach cannot be re-enrolled.
- Runtime probe: not performed.
