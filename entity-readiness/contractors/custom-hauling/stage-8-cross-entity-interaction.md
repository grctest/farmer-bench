# Stage 8 — Interaction with fields, herds, machines and staff

**Stage verdict: Partially functional.** The booking consumes a real `fieldId` and leaves crop/soil state untouched; contractor labour is excluded from operator fatigue so it cannot double-count hired labour. Distinctness from `trucking`/`combine_harvest`/`tiling`/`baling` is maintained by service ID, but the immediate path wears and fuels an owned machine for a recorded-only hire, and the cross-entity effect surface is incomplete (CH-04, CH-13). Evidence labels: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Claim | Gate | Evidence (file:symbol:line) | Class | Result |
| --- | --- | --- | --- | --- |
| Booking consumes real `fieldId` in phase M/A/E | Reachable | `machinery.ts:898–900` (`fieldId`/`field_id` alias), `:994–997` field lookup; tool phase :891 | source-verified | Pass |
| Booking does not change that field's crop or soil | Effective | `contractor-capacity.ts#bookContractor` :265–318 touches no field; `machinery.ts:1016–1191` writes only `scheduled`; Night effect no-op for hauling `coop-system.ts:398` | source-verified | Pass |
| Hired crew-days substitute for owned truck/operator without double-counting labour | Effective | Work order uses `machineId:'CONTRACTOR'`, `operatorId:'CONTRACTOR'` `machinery.ts:1375–1376`, `coop-system.ts:301–302`; fatigue loop excludes `'CONTRACTOR'` `labor-system.ts:635–647` | source-verified | Pass |
| Immediate haul hire still wears/fuels the first available owned machine | Effective | `machinery.ts:1330–1368` selects any serviceable machine, calls `applyMachineWear` and posts fuel | source-verified | Fail (CH-04 note) |
| Livestock feed / bin drawdown / elevator receiving touched only by true delivery path | Effective | No bin/receivable/herd write in either hire branch `machinery.ts:894–1424`, `coop-system.ts:320–399`; delivery work orders are separate `logistics.ts#scheduleHaulBooking` :418–470 | source-verified | Pass |
| Service stays distinct from `trucking`, `combine_harvest`, `tiling`, `baling` | Exposed | Distinct IDs `CONTRACTOR_SERVICES` `machinery.ts:92–102`; distinct rate/pool/peak rows `contractor-capacity.ts:26–65`; note both `hauling` and `trucking` map to op `'haul'` :1227, :1230 | source-verified | Pass (with note) |
| Booking record carries field/service but no explicit recorded-only marker | Settled | `supplierId: fieldId`, `productId: service` `machinery.ts:1155, 1158`; no flag | source-verified | Partial (CH-13) |

## Full trace

| Trace element | Source reality |
| --- | --- |
| Public tool/action + exact schema | `hire_contractor` :888–893; `fieldId`/`field_id` accepted and normalized (`registry-types.ts#normalizeToolArgKeys` :276–317, alias table :206–269) |
| Registration / availability predicate | `machinery.ts:885–890`; `registry.ts:498–517`; external-labour gate :510–512 |
| Handler | `machinery.ts:894–1424`; Night settlement `coop-system.ts:402–515` |
| Engine mutation | `scheduled` item :1160–1164; `workOrders` append :1401; machine wear/fuel :1342–1368 (immediate only) |
| Scheduler/Night caller | `labor-system.ts:606–611` (Night field-effect dispatcher); `scheduler` excludes `CONTRACTOR` operator from fatigue :635–647 |
| Persisted state + invariants | `supplierId`, `productId`, `quantity` :1155–1158; `assertStateInvariants` scheduled ids/due days `invariants.ts:831, 942` |
| Observation / alert | Cross-entity view `observe-views.ts#contractor` :2372–2384; no field-effect note for hauling |
| Ledger / NAV settlement | `contractor_expense`/`cash` `machinery.ts:1317–1329` or `coop-system.ts:480–492`; fuel `machinery.ts:1355–1367` |
| Evidence class | source-verified |

**Conclusion.** Cross-entity isolation is implemented: a hauling booking cannot mutate field, herd, bin or receivable state. The remaining defects are disclosure (CH-04), the missing recorded-only flag (CH-13) and the unintended machine wear/fuel on a recorded-only immediate hire (folded into CH-04's fix).
