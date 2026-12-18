# Stage 4 - Incident response

Open, respond to and inspect emergencies: `open_incident`, `respond_to_incident`,
`get_incident_status`, with the Night charge `advanceIncidentsNight` and the alert surface
`incidentAlerts`.

Header: seed `--seed 1` (probe convention), ruleset `realism_v1`, opening `standard`,
horizon 365 days / 1,460 ticks. Probe status: **not re-probed** (source-only audit).

## Trace

| Public tool/action | Registration and availability | Handler and engine mutation | Night/scheduler caller | Persisted state and invariant | Observation/alert | Ledger/NAV |
|---|---|---|---|---|---|---|
| `open_incident` | `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` order 95.1, domain `operations`, phase `M/A/E`. No `available` predicate. | `emergency-response.ts:29-42` → `engine/emergency-response.ts#openIncident` (`:364-429`). Validates the playbook, caps at `MAX_INCIDENTS` 12, derives `INC-<year>-<day>-<draw>` from the `events` stream, appends the incident and a high-severity notice. | Event auto-open at `src/farmbench/engine/events.ts:1123` calls the same `openIncident` with a descriptor. | `extendedSystems.incidents`; `invariants-extra.ts#assertIncidentState` bounds records. | `incidentAlerts` merges into observation alerts (`observe-views.ts:5048`). | No posting. |
| `respond_to_incident` | `emergency-response.ts#emergencyResponseToolEntries` order 95.2, phase `M/A/E`, hand-written closed `inputSchema` (`incidentId`, `incident_id`, `action`). | `emergency-response.ts:70-111` → `respondToIncident` (`:443-572`). Requires an open/escalated incident, a playbook action, no repeat action, ≤ 8 actions, sufficient cash. Charges cost (1.5× once escalated) to `repairs` behind `incidentResponseOnceKey`; applies `applyPlaybookAssetEffect`; marks contained when all playbook actions are done. | `advanceIncidentsNight` runs in `src/farmbench/engine/labor-system.ts:531`. | Incident `actions`, `status`, `respondedByTick`; ledger once key per incident/action heals a dropped record. | Result returns `remainingActions`, `deadlineDay`, `lossPerDayCents`, `enablingTool: respond_to_incident`, optional event response score. | Debits `repairs`, credits `cash`; asset effects are non-cash. |
| `get_incident_status` | `emergency-response.ts#emergencyResponseToolEntries` order 95.3, phase `*`, `readOnly: true`. | `:124-132` returns incidents, `incidentAlerts`, containment percentage. No mutation. | None. | Reads the incident seam. | Alerts name the enabling tool and remaining actions. | No posting. |
| Night loss pass | engine | `advanceIncidentsNight` (`:621-734`): fire cleanup first; for each open/escalated incident past its deadline, one charge per missed deadline behind `incidentLossOnceKey(incidentId, deadlineKey)`, throttled by `lastLossAbsoluteDay`, capped at `MAX_UNMITIGATED_LOSSES` 4, reduced by containment (`1 - 0.75 × containment`), multiplied by an active compound factor ≤ 2, escalating the incident. | Night labour pass. | `lossCount`, `lossDeadlineKeys` (last 4), `lastLossAbsoluteDay`; ledger once key is authoritative. | Charge notice via ledger and escalation status. | Debits `losses`, credits `cash`. |
| Ambient asset protection | engine | `applyPlaybookAssetEffect` (`:191-287`): flood `move_machinery` stamps `floodSafe` on machines, `sandbag` stamps `floodProtected` on structures, outage `check_cold_chain` stamps `coldStore`; `replant_squeeze` mints a seed lot and revives a failed stand. | `src/farmbench/engine/infrastructure-assets.ts:1685-1911` consumes the flood/cold flags when externalities damage assets. | Fields on machine/structure records. | Asset watch rows. | Seed lot mint is not posted to the ledger. |
| Machine-fire cleanup | engine | `settleMachineFireCleanupsAtNight` (`:591-608`) → `settleMachineFireCleanup` (`:823-898`): flat 4,500c cleanup once per fire id, separately from condition repair. | Night. | Machine `lastFireEventId`; ledger once key. | Notice names `repair_machine`. | Debits `losses`, credits `cash`. |

## Incident lifecycle facts (source-verified)

- Playbooks: fire 45,000c/day, 1-day deadline, actions 4,000/2,000/1,500; flood 22,000/day,
  2 days; escape 8,000/day; spill 18,000/day; outage 12,000/day. All costs are charged.
- Containment is all-or-nothing over the playbook action list
  (`incidentContainmentFraction`).
- A contained incident is never charged again, but it also remains in `incidents`
  forever (it is only skipped by the Night loop), so it can back a later insurance claim.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Every action is registered once and reachable in M/A/E | `emergency-response.ts` entries; `TOOL_BY_NAME` duplicate guard | source-verified |
| Repeating an action cannot charge twice | `respondToIncident:460-462`; `incidentResponseOnceKey`; `hasLedgerOnceKey` heal path `:470-483` | source-verified |
| Per-missed-deadline loss is charged, capped and once-keyed | `advanceIncidentsNight:644-722`; `incidentLossOnceKey:611-619`; `MAX_UNMITIGATED_LOSSES` | source-verified |
| Flood/cold-store protections reach real damage settlement | `infrastructure-assets.ts:1685-1911` reads `floodSafe`, `floodProtected`, `coldStore` | source-verified |
| A contained incident can still be the basis of a non-crop loss claim at full elapsed-day value | `non-crop-insurance.ts#deriveNonCropLossCents:626-694` (no status/containment check) | source-verified |
| `replant_field` requires the ordered replacement seed | contradicted: `emergency-response.ts:219-255` maps lots but never requires one | source-verified contradiction |
| Incident alerts handle a year boundary | contradicted: `incidentAlerts:760` uses `openedDay + deadlineDays` | source-verified contradiction |
| A multi-day incident sequence completes in a 365-day run | not run | not re-probed |

## Findings

- **F16-06** (High): contained incidents remain a full-value basis for repeated non-crop
  claims.
- **F16-12** (Medium): `replant_field` does not require or consume replacement seed.
- **F16-14** (Low): deadline day ignores the year.

## Stage verdict

**Partially functional.** Opening, responding, alerting and the once-keyed unmitigated-loss
charge are real and durable (the previously noted per-deadline charge is now implemented
correctly). The asset-protection effects that are consumed by infrastructure damage work.
The problems are that incident records remain a claim basis after containment, one
playbook action mints a replant without its seed, and the alert deadline loses the year.
