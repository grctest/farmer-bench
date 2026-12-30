# Stage 4 — Toxicity and withdrawal

## Scope

`assessCopperPoisoning` changes herd health and records the documented withdrawal days that block a sale.

## Verdict

Source-verified **Effective / Observable**; runtime not re-probed.

The assessment is dose-dependent and state-owned: it hits health, kills a share of head, stamps a 28-day (112-tick) withdrawal, and invoices a vet cost. The withdrawal is read by the single sale gate (`livestockSaleGate → saleGateForHerd`) before head or cash move, and the observation projects the copper band, margin, withdrawal countdown and sale-gate code. **Open caveats:** MIN-01 (same-day dose re-application in `mineralsFollowup`), MIN-02 (deaths drop value without a livestock write-off), MIN-05 (withdrawal refusal names a generic enabling tool).

## Evidence matrix

| # | Claim | Source | Evidence class | Result |
|---|---|---|---|---|
| 4.1 | Dose curve is species- and dose-derived | `src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning` (558): `doseMgPerHead = quantityKg * copperMgPerKg / head`; `severity = dose / COPPER_TOXIC_MG_PER_HEAD` (85) | source-verified | present |
| 4.2 | Health penalty and mortality are dose-scaled | `COPPER_POISONING_HEALTH_BASE` 6 + `SPAN` 22 × severity (87-89); `deathsHead = floor(head * severity * 0.2)` (91, 604-609) | source-verified | present |
| 4.3 | Withdrawal is 28 days / 112 ticks | `COPPER_TOXICITY_WITHDRAWAL_DAYS` (95); `withdrawalTicks = days * 4` (627) | source-verified | present |
| 4.4 | Vet cost is posted to the ledger | `COPPER_POISONING_VET_BASE_CENTS` 5,000 + 750/head (97-99); handler posts `veterinary` debit / `cash` credit (`registry-livestock-followups.ts:790-800`; `registry-livestock.ts:780-800`) | source-verified | present |
| 4.5 | Health, head and value are mutated and persisted | `applyCopperPoisoning` (781): `healthPct` (796-800), `head = head - deaths` (810-812), `valueCents` prorated (801-809) | source-verified | present |
| 4.6 | Withdrawal is written both for individual and group detail | individuals: `withdrawalUntilYearIndex/Day` + diseaseId (876-890); group: `recordTreatment(... withdrawalTicks ...)` (821-829) | source-verified | present |
| 4.7 | The sale gate blocks on that withdrawal | `livestockSaleGate` (494) → `saleGateForHerd` (719; `livestock-cohorts.ts:1743`, `checkAnimalSaleAllowed:751`); codes `WITHDRAWAL_ACTIVE` / `WITHDRAWAL_BLOCKED` / `COHORT_MIXED_WITHDRAWAL` | source-verified | present |
| 4.8 | No cash or head moves on a blocked sale | `liveHeadSaleGateBlock` (`registry-livestock.ts:2690-2715`) and `manage_livestock action=sell` refuse before settlement | source-verified | present |
| 4.9 | Night caller settles the persisted dose once per lot/day | `livestock-tick.ts:1968` → `applyNightlyCopperDose` (`livestock-nutrition.ts:926`), `copperDoseStamps` dedupe (952) | source-verified | present |
| 4.10 | The observation discloses copper band, withdrawal and gate | `observe-alerts.ts:5332-5370` (`mineral.copper.*`, `withdrawal`), `assess_copper_risk` (`w3-read-tools.ts:545`), `get_food_safety_status` (`w3-read-tools.ts:404`) | source-verified | present |
| 4.11 | NAV reads the reduced herd value | `src/farmbench/engine/scoring.ts#computeNav` (1141), livestock bucket 892-895, herd condition adjustment 699-708 | source-verified | present |
| 4.12 | Deaths drop value **without** a livestock write-off | no `livestockWriteOffEntries` call in `applyCopperPoisoning` or either handler; the helper exists at `livestock-value.ts:448` | source-verified | caveat MIN-02 |
| 4.13 | Same-day minerals dose re-applies | `mineralsFollowup` never reads or writes `copperDoseStamps`; `applyCopperPoisoning` runs per call (774-782) | source-verified | caveat MIN-01 |
| 4.14 | Withdrawal refusal's `enablingTool` is generic | `livestockSaleEnablingTool` (`livestock-sale-gate.ts:127-147`) falls through `.otherwise(... 'manage_livestock action:inspect')` for all three withdrawal codes | source-verified | caveat MIN-05 |
| 4.15 | Behaviour pinned by tests | `tests/unit/engine/chunk-t6-copper.test.ts:200-440` (herd, individual, 100/101 caps), `tests/unit/engine/copper-herd-projection.test.ts:102-123` | committed-artifact | pass on record |

## Complete trace

| Leg | Value |
|---|---|
| Public tool | `manage_livestock action=minerals` (primary); `manage_livestock action=feed` + `allowHazard:true` (secondary); read `assess_copper_risk` |
| Handler | `mineralsFollowup` (`registry-livestock-followups.ts:692`) / `feedLivestock` (`registry-livestock.ts:739`) / `copperRiskFollowup` (`registry-livestock-followups.ts:1291`) |
| Mutation | `applyCopperPoisoning` (`livestock-nutrition.ts:781`): healthPct down, head down, valueCents down, individuals stamped or a group `TreatmentRecord` written, `copperAttributionCapped` set above 100 head |
| Night caller | `advanceHerdForTick` → `applyNightlyCopperDose` (`livestock-tick.ts:1968`); the Night pass adds no ledger entry (comment at 1964-1967) |
| Observation | `herd.mineral.copper` (`observe-alerts.ts:5336`) with `doseMgPerHead`, `severityPct`, `marginMgPerHead`, `recommendedProductId`, `withdrawal.{active,copperCause,daysRemaining,untilDay}`, `saleGate.{allowed,code}`; `COPPER_RISK` alert (`observe.ts:4990`); `get_food_safety_status`; `get_herd_status` (`foundation.ts:315`) |
| Ledger effect | Vet bill: debit `veterinary` / credit `cash` (`5000 + 750*head` cents), posted on the poisoning path. Herd value drop is **not** posted to `livestock` (MIN-02). |
| Exact symbols | `COPPER_MG_PER_KG_CATTLE_MINERAL` (82), `COPPER_TOXIC_MG_PER_HEAD` (85), `COPPER_TOXICITY_WITHDRAWAL_DAYS` (95), `assessCopperPoisoning` (558), `applyCopperPoisoning` (781), `livestockSaleGate` (494), `saleGateForHerd` (1743), `computeNav` (1141) |
| Evidence class | source-verified; committed-artifact; runtime not re-probed |

## Source-derived arithmetic (worked example)

Sheep herd, 10 head, 4 kg of `mineral-mix` (160 mg Cu/kg):

- `doseMgPerHead = 4 × 160 / 10 = 64 mg` → `severity = min(1, 64/50) = 1`
- `healthPenalty = 6 + 22 × 1 = 28` points
- `deathsHead = floor(10 × 1 × 0.2) = 2`; `infectedHead = 10 × 1 × 0.5 = 5`
- `withdrawalDays = 28`, `withdrawalTicks = 112`
- `vetCostCents = 5,000 + 750 × 10 = 12,500`
- Herd value drops by the prorated 2/10 of `valueCents`; NAV reads that reduced value via the livestock bucket.

These are source-derived numbers from the formulas above, **not** a dispatcher probe.

## Notes

- `copperWithdrawalUntilDay` (702) and the per-head gate (`livestock-cohorts.ts:751-761`) use the same day-index convention as the treatment path (`registry-livestock-husbandry.ts:1157-1173`).
- The Night path is at-most-once per `(lotId, year, day)` through `copperDoseStamps` (952-975). The `minerals` handler bypasses that stamp (MIN-01).
- Stage-4 gate status: **Effective / Observable** (source-complete; MIN-01, MIN-02, MIN-05 open).
