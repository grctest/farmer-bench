# Stage 6 — Observation and alerts — `compost`

Observation is adequate for the amendment seam: a dedicated status tool publishes records and recomputed factors, and amendment alerts are wired into the observation view. 

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| `get_amendment_status` read-only, phase `*` | source-verified | PASS | registry/soil-amendments.ts:47-74 |
| Reports records, uptake, water, N-credit | source-verified | PASS | registry/soil-amendments.ts:63-72 |
| Expiry/over-application alerts wired into observation | source-verified | PASS | soil-amendments.ts:251-294; observe-views.ts:269 |
| Unknown field yields specific code | source-verified | PASS | registry/soil-amendments.ts:59-62 |
| Inventory/price/window disclosure for compost | source-verified | FAIL (N/A) | no inventory/price/window fields in status |

## Trace

- **Tool/action + schema.** `get_amendment_status` with `fieldId/field_id`; no price or inventory argument.
- **Registration/availability.** Registered once at order 24.96 (registry/soil-amendments.ts:47), provider-visible, all phases.
- **Handler.** Reads `field.amendments ?? []` and recomputes factors.
- **Engine mutation.** None (read-only).
- **Scheduler/Night.** Alerts built from state, no mutation.
- **Persisted state/invariants.** Records are the single source for both status and effect.
- **Observation/alert.** `amendmentAlerts` emits `amendment:expiring:*` and `amendment:over_applied:*` with enablingTool `apply_amendment` (string drift, F-06).
- **Ledger/NAV.** No posting.
- **Exact symbols.** `get_amendment_status`, `amendmentAlerts`, `observe-views.ts#buildObservation`, `AMENDMENT_EXPIRY_ALERT_DAYS`.
- **Evidence class.** source-verified; runtime not probed.

## Gates

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled PASS. Repeatable PASS.

## Verdict

**Partially functional** — state and expiry are disclosed, but the advertised enabling-tool string points at a non-registered tool name.
