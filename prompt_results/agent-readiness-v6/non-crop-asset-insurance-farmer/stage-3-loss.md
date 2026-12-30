# Stage 3 — Loss

**Gate:** a documented peril damages a real asset recorded in state.

**Verdict: Fail — the loss evidence is not bound to real asset damage**
(`source-verified`).

The simulation does have real, documented perils that damage real recorded
assets (fire, breakdown, wind, derecho, hail, storm, flood). The non-crop claim
path, however, does not require evidence that the insured asset was actually
damaged: it accepts any open incident id (and `open_incident` is a free agent
tool), and its event path accepts only events that carry `targetMachineId`
(breakdown and fire). Storm/weather damage to structures and machines is
recorded in state but is not attachable to a claim by event id.

## Evidence matrix

| Gate / trace element | Evidence |
|---|---|
| Public tools | `open_incident` (`src/farmbench/tools/registry/emergency-response.ts:23`, order 95.1, phase `M/A/E`, no availability predicate); `get_events`; `get_insurance_status`; `report_crop_loss` is crop-only |
| Exact schema | `open_incident`: generated closed schema with `kind` / `incidentKind` (string); `claim_non_crop_loss` accepts `policy_id`/`policyId`, `incident_id`/`incidentId`, `eventId`/`event`, `lossCents`, `lossDay`, `reportedDay` |
| Registration / availability | all are provider-visible; `open_incident` and `claim_non_crop_loss` have no cash or asset prerequisite in `availableToolsForState` |
| Handler (loss evidence) | `resolveNonCropLoss` (`src/farmbench/engine/non-crop-insurance.ts:774`) → `deriveNonCropLossCents` (`:697`) |
| Event loss path | `deriveNonCropLossCents` requires `candidate.targetMachineId === policy.policyId` and an active event tick window (`non-crop-insurance.ts:745–758`). `events.ts:762` sets `targetMachineId` only for `breakdown` and (via `fireTargetMachineId`) `fire` (`events.ts:864–868`) |
| Incident loss path | any incident whose id matches: `playbook.lossPerDayCents * elapsedDays` capped by asset value and sum insured (`non-crop-insurance.ts:712–739`); incident kind and asset id are not checked against the policy asset |
| Real damage recorded in state | Structures/machines are written down by `applyStructureWeatherDamage` (`src/farmbench/engine/infrastructure-assets.ts:1495`) and `applyMachineStormDamage` (`:1668`) from `events.ts:1189–1203`; structure fires are burned by `burnedStructures` (`events.ts:998`). Those damage paths do not persist a structure id or a general damaged-machine set on the event record |
| Incident authoring | `openIncident` (`src/farmbench/engine/emergency-response.ts:410`) creates an incident from any of the eight published kinds with no event prerequisite and no asset damage; it is exposed as the free `open_incident` tool |
| Night / scheduler caller | incident losses settle via the Night incident sweep (ledger `losses`/`cash`); event damage is applied in the event system tick; neither is linked to a non-crop claim |
| Persisted state / invariants | `state.events` holds events; `state.extendedSystems.incidents` holds `{ id, kind, openedYearIndex, openedDay, status, ... }` with no `assetIds` field; `assertProgramsState` does not bind a claim key to event/asset damage |
| Observation / alert | `get_events` and `get_observation` surface events/incidents; `get_insurance_status` does not show a loss day or an eligible loss; `get_non_crop_insurance` cannot be called with `policyId` (NCA-02) |
| Ledger / NAV settlement | an incident claim posts cash and `other_income` without an asset write-down (see Stage 4), so a claim can raise NAV with no offsetting asset loss |
| Exact source symbols | `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents`, `#resolveNonCropLoss`; `src/farmbench/engine/events.ts#createEventSystem`; `src/farmbench/engine/emergency-response.ts#openIncident`; `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries`; `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`, `#applyMachineStormDamage` |
| Evidence class | `source-verified` (no runtime probe) |

## Concrete paths examined

### Path A — free incident, unrelated asset (Critical, NCA-01)

1. `open_incident` is callable in `M/A/E` with no event and no cost. It writes
   an open `IncidentState` and a notice.
2. `claim_non_crop_loss` with `incidentId` calls `deriveNonCropLossCents`.
   The incident path finds the incident, skips containing incidents, and
   computes `min(playbook.lossPerDayCents × max(1, elapsedDays), assetValue, sumInsured)`.
   It never checks the incident kind against the policy asset, and it never
   reads a damage stamp from the asset.
3. `nonCropObservedLoss` reads the loss day from `incident.openedDay`, so the
   30-day notice clock is satisfied if the claim is filed promptly.
4. The claim is paid; the insured asset's `condition`/`resaleValueCents` is
   unchanged.
5. Repeat with other incident kinds or wait days to accumulate the loss;
   the annual cap is `min(carriedCents, sumInsuredCents)`, i.e. up to the full
   asset value per policy per year. Multiple policies can each do this.

This is a source-derived economic exploit, not just a missing edge case: it
lets an agent turn a policy into cash without any loss.

### Path B — structure storm/fire damage is not claimable by event id (NCA-04)

- A hail/wind/derecho event damages structures via
  `applyStructureWeatherDamage` and machines via `applyMachineStormDamage`, and
  a structure fire reduces condition via `burnedStructures`.
- Those event records do not carry the damaged structure id (nor a damaged
  machine list); only `fire`/`breakdown` set `targetMachineId`.
- `deriveNonCropLossCents` therefore cannot match a structure policy to a storm
  or fire event by `eventId`, even though a real asset write-down exists in
  state. The agent is left with the incident path (Path A), which is unbound.

### Path C — asset ownership is not a loss

`resolveNonCropLoss` falls back to the asset's book value when no incident or
event id is given (`source: 'asset'`), but `nonCropObservedLoss` returns `null`
for that source. The claim tool then returns `NO_LOSS_RECORD`. This guard is
correct and closes the bare-ownership path.

## Verdict detail

- **Exposed: fail.** The only evidence-exposing read (`get_non_crop_insurance`)
  is schema-blocked; `open_incident` is exposed but is not a documented peril.
- **Reachable: fail.** A claim is reachable without any real asset loss.
- **Executed: fail.** No documented peril is required to produce claim evidence.
- **Effective: fail.** The damage recorded in machine/structure state is not
  read by the loss derivation.
- **Observable and recoverable: fail.** No observation tells the agent which
  damage is eligible, and the free incident surface invites the wrong action.
- **Settled and durable: n/a (claim settlement is covered in Stage 4).**
- **Repeatable and economical: fail.** The loop is profitable without loss.

## Required fix

See [findings-and-fixes.md](findings-and-fixes.md) — NCA-01 binds incidents
to asset damage; NCA-04 records damaged asset ids on events and uses them in
`deriveNonCropLossCents`.

