# Stage 11 — Death, disposal and disease failure

Evidence class: `source-verified` (2026-12-28). Verdict: **Fully functional (source)**.

## What is expected

Lifespan 2,190 days, but copper toxicity can kill up to 20% of a flock, and flystrike/disease/lameness can end a ewe. Death removes the animal from inventory and saleable output; `assertStateInvariants` prevents a dead animal being sold or counted in the flock; rejection codes are specific and non-destructive; a diseased, toxic or withdrawn animal cannot be rerouted through another outlet to bypass `livestockSaleGate`; a copper-toxicity event applies mortality, vet cost and withdrawal exactly once.

## Evidence matrix

| Gate | Observation | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `husbandry_task action=dispose` (render/compost); `manage_livestock action=depopulate`; `euthanize_livestock`; predator controls | `animal-care.ts`; `registry-livestock.ts` | source-verified |
| Reachable | `dispose` requires a recorded death and a valid method; dead stock not saleable | `animal-care.ts` ~680–780 | source-verified |
| Executed | Night `settleMortality` applies integer head loss and writes off book value (no minting) | `livestock-tick-helpers.ts#settleMortality`; `livestock-tick.ts` | source-verified |
| Executed | `applyCopperPoisoning` removes `deathsHead` immediately and reduces `valueCents` proportionally; per-animal path marks deaths `status:'dead'` | `livestock-nutrition.ts` ~790–900 | source-verified |
| Executed | `applyNightlyCopperDose` settles a persisted daily dose stamp once (`copperDoseStampKey`); the feed handler also prevents double dose | `livestock-tick.ts:1968`; `registry-livestock.ts` ~760 | source-verified |
| Executed | `livestockSaleGate` refuses `DEADSTOCK_NOT_SALEABLE` when any dead individual exists; `CLINICAL_SICK` refuses first | `livestock-sale-gate.ts:521,740` | source-verified |
| Executed | Disease: `advanceHerdDisease` seeds severity/quarantine on Night; `herdQuarantined` blocks movement and sale; `clearHerdDisease` via vet visit | `livestock-disease.ts:220`; `call-vet.ts` | source-verified |
| Effective | Dead stock leaves the herd `head`/`individuals`, so it is excluded from production, manure and NAV | `settleMortality`; `applyCopperPoisoning` | source-verified |
| Observable | Observation publishes disease, quarantine, clinical sickness, deadstock and disposal deadline alerts | `buildObservation`; `observe-alerts.ts` | source-verified |
| Settled | Mortality write-off (`livestockWriteOffEntries`) and copper vet ledger post once; `scoreFarmRun` sums the reduced herd value | `livestock-value.ts`; `ledger.ts` | source-verified |
| Durable | `assertStateInvariants` / `assertLivestock` validate herd head, deadstock, disease, withdrawals; a dead animal cannot appear live after tick | `invariants-livestock.ts:514` | source-verified |
| Repeatable | Guard paths fail safely: sale refused mid-withdrawal or with dead stock; recovery via disposal/vet restores saleability | `livestock-sale-gate.ts` | source-verified |

## One-outlet bypass check

Every sheep exit — `manage_livestock sell`, `cull_livestock`, `send_to_processing`, `sell_product` — routes through `livestockSaleGate`/`saleGateForHerd` and/or a lot gate. There is no alternate handler that removes head on a diseased, toxic, withdrawn or dead animal without the gate. The gate checks clinical sickness before anything else so a caller label cannot clear it.

## Copper once-only settlement

- Dose is stamped with `copperDoseStampKey(lotId, yearIndex, day)`, so re-running the same day does not re-apply deaths/vet cost.
- The feed handler posts the vet ledger (`veterinary` 5,000 + 750×head) once and writes the `TreatmentRecord`.
- The Night `applyNightlyCopperDose` applies the persisted stamp when the dose came through the mineral-reserve path (no second ledger beyond the handler's).

## Findings

None open in this stage.

## Required verification

A fixed-seed probe should confirm: (a) a copper dose kills floor(head×severity×0.2) sheep and writes off their value once; (b) an immediate sale is refused with `WITHDRAWAL_BLOCKED` and the animal cannot be routed through `cull_livestock`; (c) `dispose` clears the deadstock gate; (d) `assertStateInvariants` passes after the death and withdrawal.
