# Stage 6 — Observation and alerts

## Scope

The observation/status surface must disclose regulator standing (score, band, open violations,
next enabling tool) and any standing change must not be hidden. Spatial bullets are not relevant
to this counterparty.

## Evidence matrix

| Gate | Surface | Detail | Evidence class | Result |
|---|---|---|---|---|
| Standing view | `observe-views.ts:8863` → `reputation.ts#regulatorStandingView` (492–515) | `regulatorStanding: { id, score, band, filings, openViolations, nextEnablingTool }` | source-verified | pass |
| In observation | `observe.ts:6447–6449` and `observe.ts:4181–4191` | the slice is appended to every `buildObservation` result when the tail exists | source-verified | pass |
| Reputation graph row | `observe-views.ts:8099–8110` | `reputation[]` includes `counterpartyId`, `score`, `band`, `defaults`, `violations`, `lastReason`, timestamps | source-verified | pass |
| Direct read | `get_reputation` (`community.ts:428–490`) | returns the regulator record + band; no-arg call returns the full graph | source-verified | pass |
| Requirements read | `get_nmp_status` (`compliance.ts:700+`) | returns `complianceRequirements(state)` including `inspection:<kind>` rows with `status: 'awaiting_inspection'` | source-verified | pass |
| Deadlines | `observe-alerts.ts#namedDeadlines` (1083–1100) | unfiled fixed-deadline filings appear with `enablingTool: 'file_report'` | source-verified | pass |
| Notices | `compliance.ts:481` `COMPLIANCE_PENALTY`, `compliance-night.ts:88` `INSPECTION_FINE`, `compliance.ts:613` `COMPLIANCE_AUDIT_FINDING`, `compliance.ts:428` `COMPLIANCE_WAIVED`, `compliance.ts:753` `MMP_ANNUAL_UPDATE_LATE` | the economic and standing events post typed notices | source-verified | pass |
| Open violation alert | `observe-alerts.ts` grep `violation`/`inspected` | no alert or deadline row is emitted for an uninspected violation; only `regulatorStanding.openViolations` and `get_nmp_status.requirements` disclose it | source-verified | **finding (Medium)** |
| Enabling hint | `reputation.ts:513` | `openViolations > 0 ? 'file_report' : 'get_reputation'` | source-verified | **fail (REG-01)** |
| Filing count | `reputation.ts:511` | reports `compliance?.filings`, which counts only NMP/MMP/annual snapshot writes | source-verified | **fail (REG-08)** |
| Type drift | `observe.ts:4175–4180` | declared `reputation[]` row has only `counterpartyId/score/band`, while the builder emits six more fields | source-verified | Low drift |

## Complete trace

1. `buildObservation` (`observe.ts:5582`) calls `buildObservationTail`/`buildObservationContext`
   in `observe-views.ts`.
2. `buildObservationTail` (`observe-views.ts:7486`) adds:
   - `regulatorStanding: regulatorStandingView(state)` (`:8863`);
   - the `reputation` array from `state.reputation.counterparties` (`:8099–8110`).
3. `regulatorStandingView` reads `getCounterpartyReputation(state, 'regulator')`, the compliance
   `violations` list (counts `inspected !== true`) and `compliance.filings`.
4. Night notices flow to the observation via `state.notices`; the `namedDeadlines` helper adds
   filing deadlines with `enablingTool: 'file_report'`.
5. A standing change reaches the agent on the next observation or `get_reputation` call.
6. `get_nmp_status` additionally exposes the actionable requirement list.

## Findings

- **REG-01 (Medium, open):** the `nextEnablingTool` hint names `file_report` for an open
  violation (which cannot clear it) or `get_reputation` (read-only).
- **REG-08 (Low, open):** `filings` under-reports the named filings the agent actually made.
- **REG-13 (Low, new this pass):** uninspected violations are not in `alerts`/`deadlines`; they
  are visible only through `regulatorStanding.openViolations` and `get_nmp_status`.
- **Low drift:** the `Observation.reputation` type does not declare the extra fields the builder
  returns.

## Status

**Pass with caveats.** Standing and its band are disclosed in both the dedicated slice and the
reputation graph; the next-enabling-tool hint and the filings counter are inaccurate.
Evidence class: `source-verified` only.
