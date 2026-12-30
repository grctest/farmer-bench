# Gate 4 — Propagating

**Verdict: Pass with caveats (source-verified).** Alerts name the affected entity id and structured `data` for most domain alerts, and spread paths that matter (field→follower planting, herd→feed inventory, lot→sale gate) are traceable through persisted state. A few alerts only encode ids in the free-text message or id string (e.g. broiler heat window), which is disclosure by parsing.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`; `get_field_status`, `get_herd_status`, `get_food_safety_status` read tools from `observabilityToolEntries` / `w3ReadToolEntries` |
| Registration/availability predicate | `providerVisibleTools`; phase `'*'` for the read tools |
| Handler | `observe-alerts.ts#environmentalReadinessAlerts`, `#domainObservationAlerts`, `#herdDecisionProjection`, `#fieldDecisionProjection` |
| Engine mutation | None — alerts derive from persisted entities |
| Scheduler/Night caller | Night tick mutates the coupled state; next observation re-derives the alert set |
| Persisted state | `field.fieldHistory`, `field.plowRequiredNext`, `herd.health`, `state.inventory`, `lake`/pond state, `market.contracts` |
| Observation/alert | Every alert carries `id` (usually embedding the entity id), `severity`, optional `data` with entity ids (`fieldId`, `cropId`, `marker`, `basis`), optional `enablingTool` |
| Recovery action | `enablingTool` validated by `finalizeAlert`/`domainAlert`; `salesAlertEnablingTool` fallback by id namespace |
| Buyer/disposal gate | Coupled sale gates read the same persisted entities (e.g. `livestockSaleGate`, `honeyTradeBlocked`) |
| Ledger/NAV settlement | `computeNav` prices the same inventory/herd state |
| Exact source symbol | `observe-alerts.ts#environmentalReadinessAlerts`, `#herdDecisionProjection`, `#salesAlertEnablingTool` |
| Evidence class | source-verified |

## Supporting checks

- Field-history alerts carry `data.fieldId`, `data.cropId`, `data.marker`, `data.basis`, so the agent does not have to parse the message.
- Coupled declarations exist: `crop:plow_obligation:<fieldId>` names `blocksFollowerPlanting`, `herd:*` and `dairy:*` alerts map to `manage_livestock`/`get_herd_status`.
- Alert fan-in is deduplicated by `mergeAlertsById`, preserving the highest severity row per id.

## Gaps logged

- **F-06 (Low)** — window alerts created by `domainAlert` name the herd/entity in the message and id only; they carry no `data` object and no `deadlineDay`, so an agent cannot read structured affected-id/deadline fields without string parsing.
- Guidance-only spread: an alert for one entity does not enumerate sibling entities unless each sibling carries its own alert row. That is consistent with state-derived alerts (each sibling is evaluated on the same pass) rather than a named propagation list.
