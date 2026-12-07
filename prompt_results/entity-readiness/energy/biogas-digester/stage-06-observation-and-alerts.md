# Stage 6 — Observation and alerts

## Stage question

Does the digester status and `buildObservation` disclose the head gate, condition, settlement due day, digestate lot and the next enabling tool?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_enterprise_status` and `get_power_status` registered, phase `*`. |
| Reachable | Pass | source-verified | No prerequisites. |
| Executed | Pass | source-verified | Pure projections. |
| Effective | Partial | source-verified | Status is state-derived, but the `energyExport` slice is constant-gated (BG-04). |
| Observable | Partial | source-verified | No biogas-settlement deadline alert. |
| Settled & durable | N/A | — | Read-only. |
| Repeatable | Pass | source-verified | Deterministic. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Digester status fields | `diversification.ts` 506-544 | source-verified | Gate, condition, due day, lots, enabling tool. |
| Enabling tool logic | 539-542 | source-verified | `buy_livestock` before build; `settle_biogas_revenue` after. |
| Annual revenue from record | 527-528 | source-verified | Uses `digester.annualRevenueCents`, not NAV delta (resolved item confirmed). |
| `energyExport` slice | `observe-views.ts` 1267-1278 | source-verified | Always emitted because the gate is the constant 200,000 (BG-04). |
| Settlement alert | searched `observe-alerts.ts` | source-verified | None specific to biogas; only power-outage/generator alerts. |
| Observation tail | `observe-views.ts#buildObservationTail` 3252 | source-verified | Consumes the slices. |

## Trace

`get_enterprise_status` → digester record + structure + head + inventory lots → `digesterStatus` → `buildObservation` → `observe-views` slices (`energyExport` at 1267) → `buildObservationTail` → agent.

## Source-verified specifics and gaps

- Required status disclosures exist and are state-derived (source-verified).
- The `energyExport` slice appears even with no digester because `digesterNavDeltaCents()` is a positive constant (BG-04).
- There is no deadline/alert for an unsettled biogas contract (BG-02).
