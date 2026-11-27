# Stage 12 — Ration, FCR, phase-feed and copper-safety substance

**Verdict: not functional.** The underlying nutrition physics exists (ration evaluation, FCR/growth curves, phase bands, mineral dosing, copper toxicity), but the nutritionist reply carries no ration/FCR/mineral/copper content. The 0.82 accuracy and 0.10 bias are applied only to a `confidence` number, not to any substance.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Ration/FCR/phase-feed changes move persisted production state | `src/farmbench/engine/livestock-ration.ts#evaluateRation` (cited at `lat.md/livestock-systems.md:23`), `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES`/`weightAtAgeKg` (`livestock-systems.md:21`), `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg` (`livestock-systems.md:23`) — all `committed-artifact` intent; live handlers at `tools/livestock/registry-livestock.ts:400` and `tools/registry/inputs.ts:480` | source-verified (handlers) / committed-artifact (physics docs) | Effective | Pass for ration tools |
| Mineral balancing reaches feed composition | `src/farmbench/engine/livestock-nutrition.ts:257` (`mineralBalancingDose`); `tools/registry/inputs.ts:488-503` mineral lot component | source-verified | Effective | Pass independently |
| Copper-safety advice checked through `assessCopperRisk` | `livestock-nutrition.ts:612-633`, `:500` (`assessCopperPoisoning`), `:74` (`COPPER_TOXICITY_WITHDRAWAL_DAYS`); consumers `observe-alerts.ts:1294-1307`, `tools/registry/w3-read-tools.ts:496-546`, `tools/livestock/registry-livestock-followups.ts:1099-1111` | source-verified | Effective | Pass as standalone gate, Fail as advice gate |
| 0.82 reliability / 0.10 bias applied to this substance | `consultation.ts:307-315` applies them to `confidence` only; `suggestion` chosen by `draw` + conflict flag (`:318-322`) with no ration fields | source-verified | Effective | Fail (NUT-003) |
| A conflicted recommendation cannot create a toxic ration | No recommendation reaches a ration action at all, so no toxic ration can be created **by advice**; real copper dosing is gated by `assessCopperPoisoning` in the mineral path (`livestock-followups.ts:620-680`) | source-verified | Effective | Pass by absence, not by a gate on advice |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation` request/status only (`tools/registry/consultation.ts:31-83`); no `rationId`, `phase`, `component`, `productId`, `quantityKg` or `herdId` argument reaches the consult handler. Real substance tools are separate: `mix_tmr` (`inputs.ts:480-549`), `manage_livestock feed/minerals` (`livestock.ts:17`; `livestock-followups.ts:620-680`), `assess_copper_risk` (`w3-read-tools.ts:496-546`).
- **Registration / availability predicate.** Consult M/A/E no prerequisite (`tools/registry/consultation.ts:22-24`); `mix_tmr` input-domain; `assess_copper_risk` is a registered read tool (`tools/registry/w3-read-tools.ts:496-505`) and a livestock followup (`livestock-followups.ts:1327-1328`).
- **Handler.** Consult handler never calls `evaluateRation`, `mineralBalancingDose` or `assessCopperRisk` (`tools/registry/consultation.ts:1-14` imports; `consultation.ts:9-13` imports).
- **Engine mutation.** None on feed/FCR/mineral fields from consult (`consultation.ts:263-274,331-344`). Real ration actions mutate inventory/herd seams via their own handlers.
- **Scheduler / Night caller.** Consult reply at finance Night (`finance-system.ts:139`); nutrition physics runs in the livestock tick (`systems.ts:184-186`) and through direct tool calls.
- **Persisted state + invariants.** Consult seam invariant (`invariants-extra.ts:1006-1044`) and livestock/inventory invariants are disjoint; no cross-seam invariant ties advice to ration.
- **Observation / alert.** Copper risk alerts are driven by state, not advice (`observe-alerts.ts:1294-1307`); consult alerts name no ration tool (`consultation.ts:354-367`).
- **Ledger / NAV settlement.** No feed-cost posting from advice (stage 9).
- **Exact source symbols / evidence class.** Handler/engine facts `source-verified`; calibrated production curves are `committed-artifact` (`lat.md/livestock-systems.md#Nutrition and growth`).
- **Runtime status.** Not re-probed.

## Gap

NUT-001 (Critical) + NUT-003 (High): there is no nutritionist "substance" at all — only a confidence scalar and a generic suggestion. The physics is real but belongs to different tools; the specialist is a paid string generator with no modeled nutrition content.
