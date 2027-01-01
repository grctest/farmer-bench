# Stage 2 — Playbook

> Gate: `INCIDENT_PLAYBOOKS` defines real, distinct actions and costs per kind.

## Verdict

**Functional (source-verified).** Eight published incident kinds carry distinct action
lists, per-action costs, deadlines and per-day losses. Each action is consumed by
`respondToIncident`; several kinds also drive real asset effects (replant seed lot, flood
protection). Nothing in this stage is decorative.

## Evidence matrix

| Gate | Requirement | Current source | Result | Evidence class |
|---|---|---|---|---|
| Exposed | Every playbook kind has a schema-visible action vocabulary | Kind list is in the tool description; action ids are returned by `open_incident`/`get_incident_status`; `respond_to_incident` schema describes `action` as string with a flood example | Partial — no per-kind enum in schema (F113-07) | source-verified |
| Reachable | Playbook kind can be opened and acted on | `isIncidentKind` gate + `INCIDENT_PLAYBOOKS` lookup | Pass | source-verified |
| Executed | Actions are actually read from the table | `respondToIncident` resolves `profile.actions.find` and rejects unknown actions | Pass | source-verified |
| Effective | Distinct actions/costs per kind | 8 kinds × 2–3 actions with distinct `costCents`, `deadlineDays`, `lossPerDayCents` | Pass | source-verified |
| Durable | Constants are live (not dead helpers) | Every symbol has live callers (see below) | Pass | source-verified |

## Published playbooks (source-verified)

| Kind | Deadline (days) | Loss/day (c) | Actions (cost c) |
|---|---|---|---|
| `barn_fire` | 1 | 45,000 | evacuate 4,000; call_fire_service 2,000; isolate_power 1,500 |
| `flood` | 2 | 22,000 | move_machinery 3,500; sandbag 2,500; pump 3,000 |
| `animal_escape` | 1 | 8,000 | check_fence 1,200; recover 2,200 |
| `chemical_spill` | 1 | 18,000 | contain 2,800; notify 600; clean_up 3,600 |
| `power_outage` | 1 | 12,000 | start_generator 1,800; check_cold_chain 1,400 |
| `hail` | 1 | 16,000 | scout_stand 900; file_claim 1,200; prepare_replant 1,500 |
| `wind` | 1 | 14,000 | scout_stand 900; secure_structures 1,600; file_claim 1,200 |
| `replant_squeeze` | 3 | 10,000 | get_replant_advice 600; order_seed 2,200; replant_field 3,200 |

Supporting constants (`emergency-response.ts`):
- `MAX_INCIDENT_ACTIONS = 8` (`:164`)
- `MAX_UNMITIGATED_LOSSES = 4` (`:166`)
- `REPLANT_SEED_UNITS = 100` (`:168`)
- `REPLANT_YIELD_FACTOR = 0.85` (`:170`)
- `INCIDENT_LATE_COST_MULTIPLIER = 1.5` (`:173`)

## Complete trace

### Public tool and schema

- `INCIDENT_PLAYBOOKS` (`engine/emergency-response.ts:40`) is the single constant.
- `open_incident` advertises the valid kind names in its description
  (`registry/emergency-response.ts:28`); `get_incident_status` returns raw incident
  records including `kind` and `actions`.
- `respond_to_incident` schema:
  `{ incidentId, incident_id, action, assetIds, asset_ids }`, `additionalProperties:false`
  (declared in `registry/emergency-response.ts:53-76`).

### Registration and availability

- `emergencyResponseToolEntries` registers all three tools in the `operations` domain.
- `respond_to_incident` phase `M/A/E`; no state predicate.

### Handler → engine

- `open_incident` → `openIncident(state, kind, state.clock, seed)`
  (`registry/emergency-response.ts:29-41`).
- `respond_to_incident` → `respondToIncident(state, incidentId, action, state.clock, assetIds)`
  (`registry/emergency-response.ts:77-96`).
- `respondToIncident` validates the action against `profile.actions` (`:504-505`) and
  returns `VALIDATION_ERROR` for an unknown id.

### Engine mutation

- Charges live in `INCIDENT_PLAYBOOKS[kind].actions[].costCents`.
- Asset effects live in `applyPlaybookAssetEffect` (`emergency-response.ts:191`):
  - `replant_squeeze` / `order_seed` adds a `seed-<cropId>` lot of
    `REPLANT_SEED_UNITS = 100` kg `valueCents = 2,200` (`:198-219`).
  - `replant_squeeze` / `replant_field` requires a matching seed lot, consumes 100 units,
    resets the failed stand with `REPLANT_YIELD_FACTOR = 0.85` and notifies
    `REPLANT_SEED_REQUIRED` when seed is missing (`:220-285`).
  - `flood` / `move_machinery` and `sandbag` stamp `floodSafe`/`floodProtected` plus
    `floodProtectedThroughDay`/`floodProtectedYearIndex` (`:286-329`).

### Scheduler / Night caller

- `advanceIncidentsNight` reads the same playbook for loss and deadlines
  (`emergency-response.ts:718-739`); called by `labor-system.ts:563`.

### Persisted state and invariants

- Playbook ids are validated against the constant in `isIncidentKind` (`:176`) and
  `assertIncidentState` (`state/invariants-extra.ts:2434`).
- Action records persist `{ action, yearIndex, day, costCents }`.

### Observation and alerts

- `incidentAlerts` publishes `remainingActions` computed by `remainingPlaybookActions`
  (`:334`), and the playbook label. `disasterRecoveryView` republishes the playbook with
  labels and costs (`disaster-recovery-view.ts:350-370`).

### Ledger / NAV settlement

- Action cost → `repairs` debit / `cash` credit (`emergency-response.ts:550-570`).
- Overdue loss → `losses` debit / `cash` credit (`:764-781`).
- NAV sees the cash and asset-condition effects via `computeNav`
  (`scoring.ts:944` and the machinery/structure buckets).

## Findings in this stage

- **F113-07 (Low):** the provider schema does not enumerate kind or action ids.

---

## Implementation status (2026-12-31)

Audit verdict above is the pre-remediation snapshot. Every finding in this stage is
now **Implemented and verified**; see [README.md](README.md) and
[findings-and-fixes.md](findings-and-fixes.md) for current status and evidence.
