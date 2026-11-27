# Variety-selection farmer — agent readiness v6

**Overall verdict: Partially functional**

This is a current-source snapshot, not a runtime benchmark result. Technical support and economic viability are reported separately; no provider, test suite, script, runtime probe, or CLI command was executed.

## Technical support (source-verified)

Source-verified: `get_field_status`, `get_variety_ranking`, `get_market_offers`, `order_input`, `plant_field`, `cancel_input_order` and `relicense_seed` are single registered entries that reach real handlers. `order_input` persists a variety premium and a refuge attestation; `plant_field` persists `varietyId`, `varietyYieldFactor`, `varietyGddTarget` and reweighted stress sensitivities into the plant work-order effect, and `applyCropWorkOrderCompletion` consumes them in `yieldPotential`, stand GDD target and quality. Seed is debited only for a bound work order. The loop is materially degraded: the ranking tool ranks only engine `VARIETIES` and requires two inputs one of which no public read publishes; the purchasable catalog SKU vocabulary is never ranked; refuge compliance stays a caller attestation rather than a planted-refuge gate; and several handler aliases are absent from the closed provider schema. Technical support is partial.

## Economic viability (not verifiable from source)

Not verifiable from source. No fixed-seed 365-day persona run was executed. Seed premium, refusal/short-fill, deposit/refund, class/stone/compaction effects, grade and market settlement were traced in code but not measured; neither seed 1 nor the generic reference year proves variety-fit profitability. The published reference is a committed artifact for the scripted driver, not this persona.

## Scope

The seed-variety matcher persona: per-field stress and market-destination ranking, refuge-compliant seed ordering, matched-genetics planting, stewardship, soil interaction and profit, traced over a 365-day horizon. Fertility, irrigation, planting timing and marketing are out of scope except where a variety decision directly changes them. No seed, ruleset or opening scenario was executed.

## Method and evidence labels

Prompt read in full; all non-test design and implementation-map docs plus root README/CHANGELOG read; traced registry assembly, schema export/validation, dispatcher gating, handlers, engine mutation, work-order booking/activation, settlement, observation, scoring and invariants. Searched callers of every named helper. Prior reports consulted only after current-source analysis and only as leads; prior IDs reused only when independently re-confirmed. Labels: **source-verified**, **committed-artifact**, **historical**; no **runtime-probed** claim.

## Severity counts

Critical 0; High 3; Medium 0; Low 1. Re-check live source because a concurrent A1–A16 remediation wave may have closed a mapped item.

## Stage documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 | Ranking | [stage-2-ranking.md](stage-2-ranking.md) | Not functional for purchasable varieties |
| 3 | Ordering | [stage-3-ordering.md](stage-3-ordering.md) | Partially functional |
| 4 | Planting | [stage-4-planting.md](stage-4-planting.md) | Partially functional |
| 5 | Stewardship | [stage-5-stewardship.md](stage-5-stewardship.md) | Partially functional |
| 6 | Soil interaction | [stage-6-soil-interaction.md](stage-6-soil-interaction.md) | Partially functional |
| 7 | Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable |

## Top open issues

- **H-56-1 (High):** `get_variety_ranking` ranks only engine `VARIETIES`; `rankCatalogVarieties` (the purchasable catalog SKU vocabulary used by `order_input`/`plant_field`) has no caller, and crops such as potato/alfalfa have no engine variety, so the advertised ranking cannot name what an agent can buy.
- **H-56-2 (High):** `remainingGdd`/`frostRisk` default to `NaN` and `rankVarieties` rejects non-finite values; `frostRisk` is published by no public read, so ranking cannot be driven from the tool surface alone.
- **H-56-3 (High):** refuge compliance is a caller-attested acreage checked at order time; `refugeComplianceMet` is never a planting or settlement gate, so actual planted refuge is not verified.
- **L-56-4 (Low):** handler aliases `item`, `varietyId`, `variety_id` and `seed_lot_id` are absent from the closed provider-facing schemas of `order_input`/`plant_field`.

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked table and [verification.md](verification.md) for the read list and caveats.
