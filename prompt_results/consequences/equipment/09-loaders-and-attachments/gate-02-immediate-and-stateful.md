# Gate 2 - Immediate and stateful

First effect changes persisted loader/attachment/asset/field/crop/worker/safety/
liability state.

## First persisted mutations (source-verified)

| Trigger | First mutation |
|---|---|
| Wrong attachment at configure | no state change; `WRONG_ATTACHMENT`/`IMPLEMENT_INCOMPATIBLE` refusal with ids |
| Overload at configure (sub-task supplied) | no state change; `LOADER_OVERLOAD` refusal with `overloadRatio` |
| Accepted configure | `machine.attachmentId`/`configure.attachmentId` stamp plus switch hours |
| Construct completion (structure) | structure `condition` + up to 10, `resaleValueCents` recomputed, `lastConstructWorkOrderId` stamped (`infrastructure-assets.ts:1550-1615`) |
| Construct completion (infrastructure) | asset `conditionPct` + 10 through the follow-up repair call, `lastConstructWorkOrderId`/`lastConstructMachineId` (`:1063-1125`) |
| Storm | machine/structure condition and resale written down once per event (`:1308`, `:1482`) |
| Flood exposure | asset/machine/structure damage stamps (`:1752`) |
| Night failure | `failed: true`, `failedYearIndex/Day`, condition -15 (`:3217+`) |
| Fire | condition loss, `outOfService`, `readyTick`, once-keyed cleanup cost |
| Spill | spill record, containment/cleanup state, Night liability |

## Verdict

Every reachable trigger persists state. The unreachable ones (overload wear,
tip hazard, construct defect) have no persisted consequence, which is F1/F2/F5.
