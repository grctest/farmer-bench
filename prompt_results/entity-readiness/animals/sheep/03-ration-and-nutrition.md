# Stage 03 — Ration and nutrition: good and bad (the copper trap)

Evidence class: `source-verified` (2026-12-28). Verdict: **Fully functional (source)**.

## What is expected

Sheep consume hay (2 kg/head/day) and 5 L water/head/day. Silage and sheep-mineral are substitutes. Cattle `mineral-mix` is forbidden: 160 mg Cu/kg, >50 mg/head is toxic, up to 20% mortality, 28-day withdrawal, vet 5,000 + 750/head.

## Evidence matrix

| Gate | Observation | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `manage_livestock action=feed|minerals|water`; `husbandry_task action=feed|water`; `buy_livestock` starter reserve | `manage_livestock` entry; `husbandry_task` entry | source-verified |
| Exposed | `SPECIES_RATIONS.sheep` = required `['hay','sheep-mineral']`, substitutes `['silage','sheep-mineral']`, forbidden `['mineral-mix']` | `src/farmbench/engine/livestock-ration.ts:73–78` | source-verified |
| Reachable | Feed requires an owned lot from inventory; no `mineral-mix` block on purchase; `allowHazard:true` is the explicit override | `feedLivestock` (`registry-livestock.ts` ~730) | source-verified |
| Executed | `evaluateRation('sheep', fed)` returns `complete:true, outputMultiplier:1` for hay+sheep-mineral and `complete:false, code:'FORBIDDEN_COMPONENT', outputMultiplier:0.5` when `mineral-mix` is fed | `evaluateRation` (`livestock-ration.ts:195`) | source-verified |
| Executed | `assessFeedHazard` returns `COPPER_TOXICITY` for `mineral-mix` + sheep (`FEED_COMPOSITION_CATALOG['mineral-mix'].copperMgPerKg=160`) | `livestock-ration.ts` ~336–345, 360–410 | source-verified |
| Executed | Without `allowHazard:true`, `feedLivestock` refuses with `PRECONDITION_FAILED` / `FEED_HAZARD_REFUSED` before removing feed or cash | `registry-livestock.ts` ~733–752 | source-verified |
| Executed | With `allowHazard:true`, `assessCopperPoisoning` computes dose = quantityKg×160/head, severity = min(1, dose/50), deaths = floor(head×severity×0.2), withdrawal 28 d = 112 ticks, vet = 5000 + 750×head | `livestock-nutrition.ts:555–633` | source-verified |
| Executed | `applyCopperPoisoning` mutates `head` (deaths), `healthPct`, `valueCents`, writes a `TreatmentRecord` (or per-animal `withdrawalUntil*` marks), caps attribution at 100 head | `livestock-nutrition.ts` ~780–900 | source-verified |
| Executed | Ledger: `veterinary` debit / `cash` credit = `vetCostCents`; once-keyed copper dose stamp `copperDoseStampKey(lot, year, day)` prevents double settlement at Night | `registry-livestock.ts` ~755–800; `applyNightlyCopperDose` in `livestock-tick.ts:1968` | source-verified |
| Effective | Water need is catalog-driven: `(head × 5 L)/4` per tick; supply checked by `waterAvailabilityForHerd` | `livestock-tick.ts:404–413` | source-verified |
| Effective | `rationSwitchPenalty` charges abrupt switches (<7-day transition); `heatIntakeFactor` scales intake from 32 °C | `livestock-ration.ts:444,937` | source-verified |
| Observable | `buildObservation` / `domainObservationAlerts` emit `mineral:copper-inventory:<herdId>` (high) when a `mineral-mix` lot is on hand and a sheep herd exists; `observe.ts#copperRiskAlerts` emits `copper-risk:<herdId>` | `observe-alerts.ts:3625–3643`; `observe.ts:4990` | source-verified (SH-02 resolved) |
| Settled | Vet cost posts once to the ledger; mortality removes head and book value (`settleMortality` / `applyCopperPoisoning`) | `livestock-nutrition.ts`, `livestock-tick-helpers.ts#settleMortality` | source-verified |
| Durable | Withdrawal record survives the tick and blocks sales through `saleGateForHerd` → `livestockSaleGate` | `livestock-sale-gate.ts:670` | source-verified |
| Repeatable | Feed/water accrue per tick; a second dose on the same lot/day is deduped by the copper stamp | `copperDoseStampKey`, `applyNightlyCopperDose` | source-verified |

## Copper math (exact)

- `COPPER_MG_PER_KG_CATTLE_MINERAL = 160` (from `FEED_COMPOSITION_CATALOG['mineral-mix'].copperMgPerKg`).
- `COPPER_TOXIC_MG_PER_HEAD = 50`.
- `severity = round(min(1, dose/50) × 100)/100`.
- `deathsHead = floor(head × severity × 0.2)`.
- `healthPenalty = (6 + 22 × severity)` (rounded to 0.1).
- `withdrawalTicks = 28 × 4 = 112`.
- `vetCostCents = 5000 + 750 × head`.
- Sheep are the only copper-sensitive species (`copperSpeciesTolerance`); cattle are unaffected.

## Guard rails verified

- A sheep ration of `hay` + `sheep-mineral` is complete; adding `mineral-mix` flips it to `FORBIDDEN_COMPONENT` and halves the output multiplier.
- The high-severity observation alert fires from inventory presence alone, before any dose (pre-feed disclosure).
- The 28-day withdrawal is a persisted `TreatmentRecord` the sale gate reads, so a lambs/wool/cull sale is refused with `WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE` while active.

## Findings

None open in this stage. The blocked 1-head/housing-cap and copper-alert premises are refuted by current source.
