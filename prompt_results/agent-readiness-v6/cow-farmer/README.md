# Cow farmer (dairy / beef cattle only) — agent-readiness re-audit (current source)

**Overall verdict: Partially functional. Technical support: strong across breeding, lactation, ration and manure. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.

Re-run re-derived the loop from current `src/` and `lat.md/` by direct reads. Recorded persona parameters: **seed 1–3 (reference only), ruleset `standard`, `--livestock-detail cohort|individual` documented but not probed, opening scenario scripted crop-and-layer, horizon 365 days**. No cattle-only fixed-seed driver exists, so no persona profitability is claimed.

## Stage index (section 3 of the prompt)

| Stage | File | Verdict | Top finding |
|---|---|---|---|
| 1. Orientation | `stage-1-orientation.md` | Fully functional (technical) | COW-01 |
| 2. Acquisition | `stage-2-acquisition.md` | Fully functional (technical) | COW-01 |
| 3. Reproduction | `stage-3-reproduction.md` | Fully functional (technical) | COW-01 |
| 4. Feeding and health | `stage-4-feeding-and-health.md` | Fully functional (technical) | COW-01 |
| 5. Milk and growth | `stage-5-milk-and-growth.md` | Fully functional (technical) | COW-01 |
| 6. Manure and compliance | `stage-6-manure-and-compliance.md` | Partially functional | COW-03 (resolved), COW-04 |
| 7. Sale | `stage-7-sale.md` | Fully functional (technical) | COW-01 |
| 8. Profit | `stage-8-profit.md` | Not verifiable | COW-01 |

## Finding summary

**2 open findings — COW-01 High; COW-04 Medium (enforcement half; disclosure resolved)** Full fixes and regression scenarios in `findings-and-fixes.md`.

## Now-fixed / no-longer-reproducing items

**COW-03 resolved:** the manure-liability split no longer lacks a unified readiness view. `observe.ts#manureReadinessObservation` (`:2612`) builds a `manureReadiness` block combining MMP cadence/plan status, storage `fillPct`/`daysToFull`, and application records, each with a validated enabling tool; it is published at `:2875`. This is exactly the prior proposed fix. [source-verified]

**COW-02 resolved (previous wave):** `get_profit_levers` names `manage_dairy action=get_dairy_status` and `service_cooler` as canonical live reads (`tools/livestock/livestock.ts:69,73,118`); they remain actions rather than standalone tools, matching the documented surface. [source-verified]

Re-confirmed fixed: wave-1 cattle age defaults/starter reserves and the unified sale gate + head/value write-down. [source-verified]

## Evidence limits

No runtime probe, no `bun test`, no full check chain. Cattle-only profitability is not established by the dated mixed-enterprise reference.

## Renewal (current source, 2026-11-30)

**Core gaps:** 2 open findings — COW-01 High; COW-04 Medium (enforcement half; disclosure resolved). COW-02/COW-03 resolved; no dairy- or beef-only margin.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
