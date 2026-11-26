# Stage 6 — Observation and alerts — `weed-resistance`

`scout_field` publishes the derived resistance factor, a `resistanceLimit` flag and an actionable "rotate mode of action" advice string; `spray_field` refuses at 0.9 with `RESISTANCE_LIMIT` and `enablingTool: scout_field`. There is no resistance alert in the daily observation.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `scout_field` publishes `resistance` and `resistanceLimit` | source-verified | PASS | src/farmbench/tools/registry/field-work.ts:624-625 |
| Advice string names rotation and re-scout | source-verified | PASS | src/farmbench/tools/registry/field-work.ts:630-640 |
| `SPRAY_RESISTANCE_GATE = 0.9` shared by scout and booking | source-verified | PASS | src/farmbench/tools/registry/field-work-resistance.ts:14, :20-23, :158-169 |
| No resistance alert kind in observation | source-verified | FINDING (Medium) | grep over observe-alerts.ts: zero matches |
| Resistance limit disclosed to the agent on rejection | source-verified | PASS | src/farmbench/tools/registry/field-work-resistance.ts:160-168 |

## Full trace

- **Public tool/action + exact schema.** `scout_field` (field_work, `*`, `fieldId`/`zoneId`); `spray_field` (M/A/E). Both provider-visible.
- **Registration and availability predicate.** Single registration; no hidden prerequisite — the gate is in the handler.
- **Handler.** `sprayResistanceDecision` wraps `fieldMoaResistance` (field-work-resistance.ts:20-23); scout calls it (field-work.ts:458); booking checks it (field-work.ts:142).
- **Engine mutation.** Read-only disclosure; spray booking writes a mode-of-action-stamped order on success.
- **Scheduler/Night caller.** `buildObservation` (observe.ts:2170) has no resistance field; scouting is the only disclosure path.
- **Persisted state and invariants.** `workOrders` and zone resistance persist; no invariant.
- **Observation/alert.** No proactive alert; an agent that never scouts gets no resistance signal until a spray is rejected.
- **Ledger/NAV settlement.** No posting from disclosure; resistant fields suffer lower efficacy at settlement.
- **Exact source symbols.** field-work.ts#scout_field:403-643, :458, :624-640; field-work-resistance.ts:14, :20-23, :91-171; observe.ts#buildObservation:2170; observe-alerts.ts (no resistance kind).
- **Evidence class.** source-verified; runtime not re-probed.

## Gate notes

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled n/a. Repeatable PASS.

## Stage verdict

**Partially functional** — disclosure and rejection are actionable, but only on demand.
