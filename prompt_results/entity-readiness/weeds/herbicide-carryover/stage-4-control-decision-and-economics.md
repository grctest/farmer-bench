# Stage 4 — Control decision and economics

**Result: Partially functional (decision helpers and charges are live; the
advertised herbicide price/labour are not the settled basis — HC-02).**

## Complete trace

| Element | Current-source fact | Evidence class |
|---|---|---|
| Public tool / action | `scout_field` (field_work, phase `'*'`, order 17.5) publishes the cost-ordered weed ladder; `start_work_order operation=weed tool=weeder|hoe` and `spray_field` (field_work, order 15, phase M/A/E) create the physical passes. | source-verified |
| Exact schema | `weedToolDecision({tool: 'weeder'|'hoe'|'herbicide', stage: WeedStage, cropId: string})`; `WEED_TOOL_ECONOMICS[tool] = {costCentsPerAcre, labourHoursPerAcre, chemical}`; scouting publishes `weedLadder[]`, `weedLadderSource`, `weedLadderNote`. | source-verified |
| Registration / availability | `fieldWorkToolEntries` (`scout_field`, `spray_field`), `schedulerToolEntries` (`start_work_order` order 10, M/A/E). `spray_field` gates: certifications (`sprayer_applicator`, `wps_handler`), `spray_hand` specialty, inventory, capacity; `start_work_order` gates implement ownership (HC-06). | source-verified |
| Handler | `application-constraints.ts#weedToolDecision` line 912 returns allowed/efficacy/code; `#weedToolEconomics` line 1684 resolves catalog row first then constants; `#weedPassChargeCents` line 1696 = `round(economics.costCentsPerAcre × acres)`; `#weedLadderCostOrdering` line 1710. | source-verified |
| Engine mutation | `agronomy.ts#weedCompletionCharges` line 776 charges completed passes; `crop-operations.ts#applyFieldOperationCompletion` line 1679 calls `weedToolDecision` at settlement; `crop-operations.ts` line 1167 stamps carryover on spray completion. | source-verified |
| Scheduler / Night caller | `weedCompletionCharges` is called in the agronomy system at line 2213 and settled by `settleAgronomyCharges` (Night-inclusive agronomy pass). Work orders bind machine/operator through `activate_work_order`. | source-verified |
| Persisted state / invariants | Charge is stamped on the ledger posting via `weedChargeOrderTag` / `withWeedOrderTags` (agronomy.ts lines 740–769); invariant bounds chemical state and ledger balance. | source-verified |
| Observation / alert | `scout_field` publishes the adapter ladder: weeder 800¢/0.4 h, hoe 1,400¢/0.6 h, herbicide 2,800¢/0.1 h with note "scouting itself charges no weed tool cost and books no work" (field-work.ts lines 996–1009). | source-verified |
| Ledger / NAV settlement | `agronomy-charges.ts#settleAgronomyCharges` lines 87–106 posts one balanced `crop_protection` debit / `cash` credit; `finance.cashCents` reduced by `totalChargeCents` at agronomy.ts line 2236. | source-verified |
| Exact source symbol | `application-constraints.ts#weedToolDecision` (912), `#WEED_TOOL_ECONOMICS` (1600), `#weedPassChargeCents` (1696); `agronomy.ts#weedCompletionCharges` (776); `agronomy-charges.ts#settleAgronomyCharges`; `pests.ts#pestTreatmentChargeCents` (295). | source-verified |

## Economics trace (source-derived)

- Mechanical `operation:'weed'` orders charge `weedPassChargeCents(tool, acres)`:
  800¢/ac weeder, 1,400¢/ac hoe (agronomy.ts lines 823–826).
- A public `spray_field` creates an `operation:'spray'` order, charged by
  `pestTreatmentChargeCents(profile, acres)` (agronomy.ts lines 827–835), plus a
  separate chemical inventory debit at completion — **not** the advertised
  2,800¢/ac herbicide ladder row. The 2,800¢ row is reachable only for a `weed`
  order whose `effectData.kind === 'spray_field'` and for which no weed profile
  resolves; no public work-order tool produces that shape (HC-02).
- `labourHoursPerAcre` has no settlement consumer; crew hours come from
  scheduler capacity. Published hours are advisory.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Tool decision chooses legal, stage-appropriate tool from state | `application-constraints.ts#weedToolDecision` line 912; `crop-operations.ts` line 1679 | source-verified |
| Published ladder costs are exact | `application-constraints.ts#WEED_TOOL_ECONOMICS` lines 1600–1610 | source-verified |
| Mechanical charge posts through a real work order with traceable dedupe tag | `agronomy.ts#weedCompletionCharges`, `#weedChargeOrderTag`, `#withWeedOrderTags`; `agronomy-charges.ts#settleAgronomyCharges` | source-verified |
| Herbicide ladder price/labour are advisory, not the standard settled charge | `agronomy.ts` lines 827–835; `pests.ts#pestTreatmentChargeCents` | source-verified (HC-02) |

**Gates:** Exposed pass; Reachable pass (spray gated by certs/inventory/scouting);
Executed static pass; Effective pass; Observable pass with the HC-02 caveat;
Settled/durable pass; Repeatable/economical not re-probed.
