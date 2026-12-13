# Stage 3 - Loss

Documented losses are derived from persisted incidents, active events on the
insured asset, or the asset's book value. The incident leg does not tie the
incident's kind or damage to the insured asset, and incidents can be opened for
free, so the agent can manufacture claim evidence (INS-03).

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Asset truth | - | - | `insuredAssetValueCents` | Matches a machine/equipment id or structure id and reads book value; null when unknown | - | State-derived | - | - | `src/farmbench/engine/non-crop-insurance.ts#insuredAssetValueCents` | source-verified |
| Incident leg | `claim_non_crop_loss` (`incidentId`) | `insuranceToolEntries` order 32.3 | Claim handler | `loss = min(playbook.lossPerDay x max(1,elapsedDays), asset value ?? sumInsured, sumInsured)` | - | Incident persisted by `open_incident`; any incident id is accepted | - | - | `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents:641-667` | source-verified |
| Incident reachability | `open_incident` | `emergencyResponseToolEntries` | `openIncident` | Posts no cash and needs no hazard | - | One incident per open call | - | - | `src/farmbench/engine/emergency-response.ts#openIncident` | source-verified |
| Event leg | `claim_non_crop_loss` (`eventId`) | Same | Same | Requires a same-year, active event whose `targetMachineId` equals the policy id; loss from `eventLossCents` capped by asset and sum insured | - | Persisted event | - | - | `src/farmbench/engine/non-crop-insurance.ts#deriveNonCropLossCents:668-692` | source-verified |
| Asset fallback | Same | Same | Same | Asset book value is returned as evidence but `nonCropObservedLoss` resolves it to null -> `NO_LOSS_RECORD` | - | - | - | - | `src/farmbench/tools/registry/insurance.ts#nonCropObservedLoss:134-173` | source-verified |
| Hint clamp | Same | Same | `resolveNonCropLoss` | A caller `lossCents` is only a hint, clamped to the documented loss; positive safe integer and <= sum insured | - | - | `ignoredArgs` includes `lossCents` when clamped | - | `src/farmbench/engine/non-crop-insurance.ts#resolveNonCropLoss` | source-verified |

## Walk decision

- A documented peril damages a real asset recorded in state: **present for the
  event leg**; the incident leg records no asset damage and accepts any incident.
- Fully functional: **partially** (INS-03).
