# Stage 4 — Flood incident playbook response

Emergency playbooks must be exposed and actually change state.

**Design intent:** `lat.md/runner-scripts.md` / `lat.md/environmental-systems.md#Environmental readiness integration` describe incident playbooks; `lat.md/tool-catalog.md` lists emergency work orders.

**What works (source-verified):** `INCIDENT_PLAYBOOKS.flood` (`emergency-response.ts:29-53`, action ids `move_machinery`, `sandbag`, `pump`) is reachable through the `respond_to_incident` tool (`tools/registry/emergency-response.ts:51`). `respondToIncident` (`emergency-response.ts:318-409`) validates preconditions, charges a state-derived cost (1.5× when escalated), posts a ledger entry, applies asset effects (`applyPlaybookAssetEffect`), marks the incident contained when complete, and reports `remainingActions`, `deadlineDay` and `lossPerDayCents`. Alerts surface playbook progress (`observe-views.ts:1408`, `observe.ts:1242`).

**No new finding:** the playbook is real state mutation, not a notice-only result. The major-flood magnitude gap (F-2) affects how severe the incident is, not whether the playbook works.

**Verdict:** playbook response is live and consequential.
