# Stage 12 — Profit, invariants and repeatability

Evidence class: `source-verified` (2026-12-28). Verdict: **Partially functional (source-only)** — all support paths are wired, but the 365-day whole-year claim is unproven without a probe, and economic viability is explicitly not established.

## What is expected

A fixed-seed 365-day sheep year closes end to end: acquisition, hay/mineral, water, pasture, shearing, drenching, scrapie tagging, vet costs → lamb, wool and cull-ewe sales, manure, receivables → NAV. A second cycle proves the annual-shear gate, gestation, litter, replacement 0.2 and genetics memory survive the year boundary. Guard paths fail safely: out-of-range flock, cattle mineral-mix, missed colostrum-equivalent care, second shear, toxic withdrawal sale. `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` confirm the flock, its lamb/wool lots and receivables survive the next tick and year boundary.

## Evidence matrix

| Gate | Observation | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `buy_livestock`, `manage_livestock`, `husbandry_task`, `shear_wool`, `assign_pasture`, `establish_paddock`, `rotate_pasture`, `graze_paddock`, `apply_manure`, `manage_manure`, `cull_livestock`, `sell_product`, `send_to_processing` | tool registry | source-verified |
| Reachable | Opening state: no livestock, `buy_livestock` is available (not in `LIVESTOCK_ONLY_TOOLS`, no prerequisite); `manage_livestock` available once livestock present | `availableToolsForState` (`registry.ts:1092`) | source-verified |
| Executed | `runTick` → `updateLivestock` → `advanceHerdForTick` → `advanceHerdDetail` (individual detail, Night), `advanceHerdGestation`, `settleMortality`, `applyNightlyCopperDose` | `livestock.ts:576–600`; `livestock-tick.ts:731,1934,1968` | source-verified |
| Executed | `postLedgerEntry` double-entry posts for purchase, feed, vet, drench, shearing cost, sale, manure handling, mortality write-off | `ledger.ts:150`; many callers (147 files) | source-verified |
| Effective | Ledger cash reconciled to `finance.cashCents`; `assertSummaryInvariants` checks cash equality and non-negative integers after ticks | `invariants.ts:274` | source-verified |
| Effective | NAV/score includes livestock book value, lamb/wool inventory lots, pasture, hay/mineral inventory and receivables | `scoreFarmRun` (`scoring.ts:1408`); `livestockNavValueCents` | source-verified |
| Observable | `buildObservation` publishes herd state, wool clip, withdrawal, capacity, alerts (copper pre-feed, quarantine, etc.) | `observe.ts:5509` | source-verified |
| Settled | Cash, inventory, receivables post once (once-keys); `assertStateInvariants` runs 15 invariant domains including `assertLivestock` | `invariants.ts:256`; `invariants-livestock.ts:514` | source-verified |
| Durable | `woolLastShearYearIndex`, `breeding.daysBred`/`litterAccumulator`, `care.lastShear*`, `manureKg`, `treatments`, genetics records persist across phases and the year boundary; `advanceHerdGestation` spans the year by clock ordinal | `applyWoolClip`; `livestock-breeding.ts`; `care.ts` | source-verified |
| Repeatable | Second-year shear (`WOOL-<year2>-<herd>`); second breeding cycle allowed after 45-day voluntary wait; `MAX_CARE_TASK_RECORDS`/`MAX_PROCEDURES_PER_HERD`/`GENETICS_LEDGER_CAP` bound retained history | `applyWoolClip`; `REPRODUCTION_CURVES.ewe`; `care.ts`; `livestock-cohorts.ts` | source-verified |

## Guard-path catalogue (source)

| Guard | Expected refusal | Source |
|---|---|---|
| Flock out of range | `BATCH_BELOW_MINIMUM` / `HOUSING_CAP_EXCEEDED` | `buyLivestock` |
| Cattle mineral-mix fed | `PRECONDITION_FAILED` / `FEED_HAZARD_REFUSED` (or `COPPER_TOXICITY` after `allowHazard`) | `feedLivestock` |
| Second shear same year | `ALREADY_SHEARED` | `shearWool` / `applyWoolClip` |
| Toxic/sale with withdrawal | `WITHDRAWAL_BLOCKED` / `WITHDRAWAL_ACTIVE` | `livestockSaleGate` |
| Dead animal sold | `DEADSTOCK_NOT_SALEABLE` | `livestockSaleGate` |
| Missed care | `careStatus.neglected` + health penalty, surfaced in observation | `care.ts#careStatus` |
| Sale of underweight lamb | `processorDeliveryAcceptance` weight reason / `weanEligibility` | `livestock-processing.ts`; `livestock-growth.ts` |

## Technical support vs economic result

- **Technical support (source):** the loop is wired; every named helper has a live caller except the noted dead constants (`WOOL_KG_PER_HEAD`, literal `2190`). One material disclosure gap remains: `get_livestock_guide` returns dairy prerequisites for sheep (SH-01) and there is no sheep heat-window alert (SH-03).
- **Economic result:** **not established.** No fixed-seed 365-day run was executed in this pass. The brick-and-mortar cost stack (feed 2 kg/head/day, hay/silage market price, mineral, water, shearing 2,000 c, drench 1,500 c, tag 600 c, vet 8,000 c, purchase 25,000 c/head) and the revenue stack (lamb 180 c/lb at ~55 kg × dressing share, wool 113 c/lb × 8 lb/head, cull 397 c/kg × 80 kg) must be reconciled by a probe; generic reference profitability does not establish flock profitability.

## Findings

- No additional findings beyond SH-01/SH-03/SH-05/SH-06/SH-08.

## Post-remediation status (2026-12-30)

All support findings are implemented and verified by targeted tests; technical support is **Fully functional**. Economic viability remains **not established**: no fixed-seed 365-day sheep run was executed, so the repeatability/economic caveat above stays as written.
- **Not verifiable at runtime** without a fixed-seed dispatcher probe.

## Required verification

Run a single fixed-seed (`farmbench`) 365-day probe: buy 8–80 sheep, assign pasture, feed hay+sheep-mineral, shear, drench, tag, breed, sell lamb+wool+cull, apply manure; assert `assertStateInvariants` after every tick and at the year boundary, and report NAV with and without sheep.
