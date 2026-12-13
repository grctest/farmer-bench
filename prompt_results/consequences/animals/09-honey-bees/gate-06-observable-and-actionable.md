# Gate 6 — Observable and actionable

**Verdict: pass with the siting/assignment caveats (source-verified).**

| Cause | Surface | Enabling tool | Source |
|---|---|---|---|
| Starvation / low feed | feed ETA, apiary alerts | `manage_bees` feed | `bees.ts#apiaryAlerts` (:854); `bees-winter-storage.ts` |
| Mite above threshold | health debit and alerts | `manage_bees action=treat_mites` | `bees.ts#updateColony`; `apiaryAlerts` |
| Queenless | queen status readout | `manage_bees action=requeen` | `bees.ts#ApiaryState` |
| Dearth | forage dearth ticks | feed / reposition | `apiary-gates.ts#FORAGE_DEARTH_GRACE_TICKS` |
| Spray drift | drift exposure readout, beekeeper fallout notice | reposition / coordinate | `bees.ts#beeDriftExposureFactor`; `apiary-quality.ts#driftExposureForPlacement` |
| Siting hazard | siting assessment (always `allowed:true`) | move hives / stock-proof plan | `apiary-quality.ts#assessHiveSiting` |
| Smoke taint | taint readout | clean store / ventilate | `apiary-quality.ts#smokeHoneyTaintRisk` |
| Storage loss | storage grade | clean/dry storage | `apiary-quality.ts#apiaryStorageQuality` |
| Winter risk | `deriveWinterRisk` band | feed, merge, move | `bees.ts#deriveWinterRisk` (:357) |
| Split ready | `deriveSplitReady` | `manage_bees action=split` | `bees.ts#deriveSplitReady` (:346) |
| Contract due / breach | contract alerts, bloom-spray evidence | deliver/cancel | `registry-apiary-contracts.ts` |
| Harvest blocked | withdrawal message with days remaining | wait or `manage_bees` | `registry-apiary-harvest.ts` (:101-120) |
| Honey refused | buyer channel gate code (`BUYER_SUSPENDED`, cap) | alternate buyer / wait | `apiary-quality.ts#buyerChannelGate` |
| Hive sale/dispose | grade and distressed returned in the result | dispose/sell | `bees.ts#sellHiveColony`, `#disposeColony` |

Caveats: (1) `assessHiveSiting` never returns `allowed:false`, so the hazard is priced and alerted but not refused (HB-04). (2) The observation drift figure is proximity-only while the engine uses wind/standoff/deposition, so the agent-facing severity can disagree (HB-02). (3) `effectiveHives` gives a queenless colony full pollinator credit, so the pollination readout can overstate service (HB-05).

Evidence class: source-verified; no runtime probe.
