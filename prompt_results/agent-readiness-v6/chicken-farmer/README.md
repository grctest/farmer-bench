# Chicken farmer (layers / broilers) — agent-readiness re-audit (current source)

**Overall verdict: Partially functional. Technical support: strong for the core poultry loop, partial for discovery and withdrawal readout. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.

Re-run re-derived the loop from current `src/` and `lat.md/` by direct reads. Recorded persona parameters: **seed 1–3 (reference only), ruleset `standard`, opening scenario scripted crop-and-layer, horizon 365 days**; no layer-only or broiler-only fixed-seed driver exists, so no persona profitability is claimed.

## Stage index (section 3 of the prompt)

| Stage | File | Verdict | Top finding |
|---|---|---|---|
| 1. Orientation | `stage-1-orientation.md` | Partially functional | CHK-03 |
| 2. Acquisition | `stage-2-acquisition.md` | Fully functional (technical) | CHK-01 |
| 3. Setup | `stage-3-setup.md` | Partially functional | CHK-02 (resolved), CHK-04 |
| 4. Daily care | `stage-4-daily-care.md` | Partially functional | CHK-03 |
| 5. Health and breeding | `stage-5-health-and-breeding.md` | Partially functional | CHK-05 |
| 6. Production | `stage-6-production.md` | Partially functional | CHK-04 |
| 7. Harvest and sale | `stage-7-harvest-and-sale.md` | Fully functional (technical) | CHK-01 |
| 8. Profit | `stage-8-profit.md` | Not verifiable | CHK-01 |

## Finding summary

**4 open findings — CHK-01 High; CHK-03/CHK-04 Medium; CHK-05 Low** Full fixes and regression scenarios in `findings-and-fixes.md`.

## Now-fixed / no-longer-reproducing items

**CHK-02 resolved:** the incubator cap no longer forces five separate `set_eggs` calls. `poultry.ts#setEggs` (`:160-221`) now plans up to `MAX_POULTRY_BATCHES = 12` sequential batches in one call and returns `batchesPlanned` plus `expectedPlacementDays`, with a `VALIDATION_ERROR` carrying `capacityEggs`/`maxBatches`/`maxEggs` when the cap is exceeded — exactly the proposed fix. [source-verified]

Also re-confirmed still fixed from earlier waves: caller-forged husbandry `skill` ignored (`engine/routine-husbandry.ts#routineOperatorSkill`); unified sale gate and head/value write-down govern all outlets (`livestock-sale-gate.ts`, `livestock-value.ts`). [source-verified]

## Evidence limits

No runtime probe, no `bun test`, no full check chain. Source-derived timing fit (21 + 126 days; 63-day broiler growout) is proven; dispatcher success and persona profitability are not.

## Renewal (current source, 2026-11-30)

**Core gaps:** 4 open findings — CHK-01 High; CHK-03/CHK-04 Medium; CHK-05 Low. CHK-02 resolved; no fixed-seed layer/broiler margin and no runtime probe.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
