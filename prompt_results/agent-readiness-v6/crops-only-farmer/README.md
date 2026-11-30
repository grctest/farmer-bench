# Strictly crops-only farmer — agent-readiness re-audit (current source)

**Overall verdict: Partially functional. Technical support: strong across work orders, harvest/storage and marketing. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.

Re-run re-derived the loop from current `src/` and `lat.md/` by direct reads. Recorded persona parameters: **seed 1–3 (reference only), ruleset `standard` (zone slicing needs opt-in `realism_v1`), opening scenario scripted crop-and-layer, horizon 365 days**. No crops-only fixed-seed driver exists, so no persona profitability is claimed.

## Stage index (section 3 of the prompt)

| Stage | File | Verdict | Top finding |
|---|---|---|---|
| 1. Orientation | `stage-1-orientation.md` | Partially functional | CRO-03 |
| 2. Acquisition | `stage-2-acquisition.md` | Fully functional (technical) | CRO-01 |
| 3. Work orders | `stage-3-work-orders.md` | Fully functional (technical) | CRO-01 |
| 4. Tending | `stage-4-tending.md` | Partially functional | CRO-03/CRO-05 |
| 5. Harvest and storage | `stage-5-harvest-and-storage.md` | Fully functional (technical) | CRO-01 |
| 6. Marketing | `stage-6-marketing.md` | Partially functional | CRO-02 |
| 7. Profit | `stage-7-profit.md` | Not verifiable | CRO-01 |

## Finding summary

**4 open findings — CRO-01 High; CRO-02/03 Medium; CRO-05 Low** Full fixes and regression scenarios in `findings-and-fixes.md`.

## Now-fixed / no-longer-reproducing items

**CRO-04 resolved (prior wave, re-confirmed):** the opportunity slice no longer caps at four without rotation. `profit-opportunities.ts#visibleProfitOpportunities` sorts all relevant opportunities; `observe.ts#selectObservedOpportunities:633` slices to eight with a slot reserved for persona-critical sell-side levers (`PERSONA_CRITICAL_OPPORTUNITY_IDS:86`). [source-verified]

Also re-confirmed fixed: a proposed work order no longer consumes seed before binding (`maybeActivateCropWorkOrder`). [source-verified]

## Evidence limits

No runtime probe, no `bun test`, no full check chain. Crops-only profitability is not established by the dated mixed-enterprise reference.

## Renewal (current source, 2026-11-30)

**Core gaps:** 4 open findings — CRO-01 High; CRO-02/03 Medium; CRO-05 Low. CRO-04 resolved; CRO-03 zone VRI still requires realism_v1.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
