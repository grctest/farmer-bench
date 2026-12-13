# Stage 6 - Observation and alerts

**Verdict: Partially functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Does the digester status surface disclose the head gate, condition, settlement due day, digestate lot and the next enabling tool, and does `buildObservation` carry it?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Status tool | `get_enterprise_status.digesterStatus` (`src/farmbench/tools/registry/diversification.ts:505-543`): `installed`, `digesterId`, `herdHead`, `requiredHead`, `headShortfall`, `gateMet`, `flatRevenue`, `annualRevenueCents`, `decommissionLiabilityCents`, `condition`, `settlementDueDay: 365`, `lastSettledYearIndex`, `digestateLots[]`, `enablingTool`. |
| Observation | `buildObservation` publishes diversified counts (`src/farmbench/engine/observe.ts:3891`); the sales slice `energyExport` is gated `exportableKwh > 0 \|\| digesterNavDeltaCents() > 0` (`observe-views.ts:1346-1357`), and `digesterNavDeltaCents()` is exactly 0. |
| Alerts | No digester-specific notice, deadline or opportunity beyond the generic energy lever; `manureAlerts` covers manure storage, not the digester.
| Enabling tools | `buy_livestock` (head gate), `settle_biogas_revenue`, `apply_digestate`, `buy_automation`/`refuel_generator` (power gate), `borrow_operating_line` (cash).

## Trace

1. The status block is complete and state-derived for a digester that exists.
2. `buildObservation` only exposes counts; the per-entity detail lives in the status tool.
3. The energy export slice cannot render for a digester-only farm because its digester disjunct is a constant false, so the digestate/revenue observation is absent from the observation stream.

## What holds

- Head gate, condition, due day, lots and enabling tool are disclosed by the status tool.
- No caller labels are trusted.

## Gaps

- **Digester-only farms get no `energyExport` slice** (EN-BG-06): the gate's `digesterNavDeltaCents() > 0` is always false. Fix: gate on `digesters.length > 0`.
- **No settlement deadline alert and no Night caller** (EN-BG-05): `settlementDueDay` is not enforced or warned.
- Capacity on the structure can disagree with the reported herd head (EN-BG-07).

## Finding links

EN-BG-05 (Low), EN-BG-06 (Low), EN-BG-07 (Low).
