# Stage 6 — Observation and alerts — `herbicide-carryover`

The only agent-facing disclosure of carryover is the raw `get_field_status` readout. `buildObservation`/`observe-views.ts` carries no carryover field, `scout_field` does not report it, and `observe-alerts.ts` has no carryover or plant-back-residue alert kind.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `get_field_status` publishes raw `herbicideCarryover` | source-verified | PASS | src/farmbench/tools/registry/observability.ts:670 |
| `buildObservation` has no carryover readout | source-verified | FINDING (Medium) | grep over observe.ts/observe-views.ts: no `herbicideCarryover` |
| `scout_field` output omits carryover | source-verified | FINDING (Medium) | src/farmbench/tools/registry/field-work.ts:605-641 |
| No carryover/plant-back-residue alert | source-verified | FINDING (Medium) | grep over src/farmbench/engine/observe-alerts.ts: zero matches |
| Plant-back gate is disclosed in planning tools, not tied to residue | source-verified | PARTIAL | src/farmbench/tools/registry-work-order-planning.ts:398 |

## Full trace

- **Public tool/action + exact schema.** `get_field_status` (field_work, `*`) with `fieldId`/`field_id`; `scout_field` (field_work, `*`) with optional `zoneId`.
- **Registration and availability predicate.** Both single, provider-visible, no carryover prerequisite.
- **Handler.** `getFieldStatus` copies `field.herbicideCarryover ?? null` (observability.ts:670); scouting computes pest pressure but never reads carryover.
- **Engine mutation.** Read-only; scouting writes `scoutingHistory` only.
- **Scheduler/Night caller.** `buildObservation` (observe.ts:2170) runs after tick systems; carryover decayed value is not projected into it.
- **Persisted state and invariants.** No mutation; residue persists untouched by observation.
- **Observation/alert.** Raw status only. No threshold, no next enabling tool, no alert for a high-residue field.
- **Ledger/NAV settlement.** No disclosure-linked posting.
- **Exact source symbols.** observability.ts:317, :670; field-work.ts#scout_field:403-643, :605-641; observe.ts#buildObservation:2170; observe-views.ts (no carryover); observe-alerts.ts (no carryover kind).
- **Evidence class.** source-verified; runtime not re-probed.

## Gate notes

Exposed PARTIAL. Reachable PASS. Executed PASS. Effective PARTIAL. Observable PARTIAL. Settled n/a. Repeatable PASS.

## Stage verdict

**Partially functional** — an agent must explicitly call `get_field_status` to learn residue; the daily observation gives no warning.
