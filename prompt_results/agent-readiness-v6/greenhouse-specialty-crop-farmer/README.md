# Greenhouse / protected high-value crop farmer — agent-readiness re-audit (current source)

**Overall verdict: Partially functional. Technical support: strong across climate, structure, transplants, postharvest and direct/specialty sale. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.

Re-run re-derived the loop from current `src/` and `lat.md/` by direct reads. Recorded persona parameters: **seed 1–3 (reference only), ruleset `standard`, opening scenario scripted crop-and-layer, horizon 365 days**; no protected-cultivation fixed-seed driver exists, so no payback claim is made.

## Stage index (section 3 of the prompt)

| Stage | File | Verdict | Top finding |
|---|---|---|---|
| 1. Orientation | `stage-1-orientation.md` | Partially functional | GRH-05 |
| 2. Capital and setup | `stage-2-capital-and-setup.md` | Partially functional | GRH-02 |
| 3. Transplants | `stage-3-transplants.md` | Partially functional | GRH-05 |
| 4. Planting and tending | `stage-4-planting-and-tending.md` | Partially functional | GRH-03 |
| 5. Harvest and postharvest | `stage-5-harvest-and-postharvest.md` | Partially functional | GRH-04 |
| 6. Sale and profit | `stage-6-sale-and-profit.md` | Not verifiable | GRH-01 |

## Finding summary

**5 open findings — GRH-01 High; GRH-04 Medium; GRH-02/03/05 Low** Full fixes and regression scenarios in `findings-and-fixes.md`.

## Now-fixed / no-longer-reproducing items

No prior GRH finding was fully resolved this re-run. Two partial improvements were re-confirmed and the findings reframed at Low:
- **GRH-03 partial:** `observe-views.ts:1941-1951` publishes `diseaseFactor` alongside sticky counts; the sticky rows themselves are still not marked advisory (the `advisory` field at `:1346` is bin dust fire risk, not sticky cards). [source-verified]
- **GRH-05 partial:** `tools/registry/greenhouse.ts:227` publishes `transplantAlerts`; `get_field_status` still lacks `expiryDay`/`cellsRemaining`/`compatibleCrops`. [source-verified]

## Evidence limits

No runtime probe, no `bun test`, no full check chain. Protected-cultivation payback is not established by the dated mixed-enterprise reference.

## Renewal (current source, 2026-11-30)

**Core gaps:** 5 open findings — GRH-01 High; GRH-04 Medium; GRH-02/03/05 Low. No GRH finding fully closed this wave; GRH-03/05 fixed halves noted, postharvestProduceGrade now grades processed lots.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
