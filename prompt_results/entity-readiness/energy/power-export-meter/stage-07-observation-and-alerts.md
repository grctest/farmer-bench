# Stage 7 — Observation and alerts

## Stage question

Do `get_power_status`, `get_enterprise_status`, `buildObservation` and power alerts disclose metered kWh, export share, price, receivable and settlement due date, and is a hidden balance reported as agent friction?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | Status tools registered, phase `*`. |
| Reachable | Pass | source-verified | No prerequisites. |
| Executed | Pass | source-verified | Pure projections. |
| Effective | Partial | source-verified | Balance and quote are shown, but the meter tool is advertised with no balance, and no deadline is emitted. |
| Observable | Partial | source-verified | Outage alerts exist; pending export balance has no alert/deadline. |
| Settled & durable | N/A | — | Read-only. |
| Repeatable | Pass | source-verified | Deterministic. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Metered kWh and quote | `operations.ts#get_power_status` 858-870 | source-verified | `power.exportMeterKwh` + `exportQuote`. |
| Export share and price | 867-869 | source-verified | `gridExportShare`, quote tariff. |
| Settlement due date | 869 | source-verified | `settlementDueDay: 365`. |
| Receivable | `power-system.ts` settlement posts cash directly; `PowerState` has no receivable field | source-verified | No receivable is modelled; cash-only is a valid alternative per the prompt. |
| Enabling tool advertised unconditionally | `operations.ts` 879, 885 | source-verified | PE-05. |
| `energyExport` slice | `observe-views.ts` 1267-1278 | source-verified | Emitted whenever `digesterNavDeltaCents() > 0` (constant) or kWh > 0. |
| Pending-export alert | searched `observe-alerts.ts` | source-verified | Absent (PE-02). |
| Outage alerts | `observe-alerts.ts` 1563-1570, 2845-2846 | source-verified | Present. |

## Trace

`get_power_status` → power record + quote → `buildObservation` → `observe-views` slices (`energyExport` at 1267) → `buildObservationTail` → `observe-alerts` power outage alerts → agent.

## Source-verified specifics and gaps

- The metered balance, export share, price and due day are disclosed (source-verified).
- No receivable exists because settlement is immediate cash; the prompt allows "cash or a receivable".
- A pending balance that the agent forgets has no alert or deadline (PE-02).
- `get_power_status` advertises `settle_power_export` even when the meter is empty, and the standalone-surplus advisory points at the same tool although that helper has no public settlement path (PE-05).
