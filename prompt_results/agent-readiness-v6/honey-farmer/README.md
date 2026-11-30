# Honey farmer (apiary only) — agent-readiness re-audit (current source)

**Overall verdict: Partially functional. Technical support: strong across colony, pollination, harvest and sale. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.

Re-run re-derived the loop from current `src/` and `lat.md/` by direct reads. Recorded persona parameters: **seed 1–3 (reference only), ruleset `standard`, opening scenario scripted crop-and-layer, horizon 365 days**; no apiary-only fixed-seed driver exists, so no persona profitability is claimed.

## Stage index (section 3 of the prompt)

| Stage | File | Verdict | Top finding |
|---|---|---|---|
| 1. Orientation | `stage-1-orientation.md` | Partially functional | HNY-03 |
| 2. Establishment | `stage-2-establishment.md` | Fully functional (technical) | HNY-01 |
| 3. Colony management | `stage-3-colony-management.md` | Fully functional (technical) | HNY-01 |
| 4. Pollination | `stage-4-pollination.md` | Fully functional (technical) | HNY-01 |
| 5. Harvest | `stage-5-harvest.md` | Fully functional (technical) | HNY-02 (resolved) |
| 6. Sale and profit | `stage-6-sale-and-profit.md` | Not verifiable | HNY-01 |

## Finding summary

**2 open findings — HNY-01 High; HNY-03 Low** Full fixes and regression scenarios in `findings-and-fixes.md`.

## Now-fixed / no-longer-reproducing items

**HNY-02 resolved:** advisory extraction now explicitly advertises the distinction. `manageBeesExtraction` results carry `mintsLot: false` and `enablingTool: 'manage_bees action=harvest'` (`registry-livestock-bees-actions.ts:1333,1386`), and the harvest handler enforces `requiredPhase: 'evening'` (`registry-apiary-harvest.ts:68-72`). This is the prior proposed fix. [source-verified]

**HNY-04 resolved (prior wave, re-confirmed):** `registry-livestock-bees.ts:87` publishes `choreCapacityBound`, `:173` publishes `maxColonies`. [source-verified]

**HNY-05 resolved (prior wave, re-confirmed):** `registry-apiary-contracts.ts#inspect_contracts:227` returns raw contracts including `settlementKind` (`bees.ts:304,1537,1575`). [source-verified]

**HNY-03 partial:** caller overrides are ignored and echoed via `ignoredArgs`; only the dedicated status alias remains open. [source-verified]

## Evidence limits

No runtime probe, no `bun test`, no full check chain. Apiary-only profitability is not established by the dated mixed-enterprise reference.

## Renewal (current source, 2026-11-30)

**Core gaps:** 2 open findings — HNY-01 High; HNY-03 Low. HNY-02/04/05 resolved; no fixed-seed apiary margin.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
