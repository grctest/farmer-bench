# Stage 5 — Health and biosecurity: best and worst

## Scope

Vaccination/mineral programme, vet care, withdrawal compliance, disease
progression, welfare, dystocia, colostrum window and vet fee settlement.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Treatment persistence | `livestock-health.ts#recordTreatment` persists bounded treatment records; called from `registry-livestock-husbandry.ts#treatLivestock` (withdrawal product labels enforced, `WITHDRAWAL_TOO_SHORT`). | source-verified |
| Withdrawal block | `livestock-health.ts#withdrawalTicksRemaining` = `max(0, startedTick + withdrawalTicks - currentTick)`; `saleGateForHerd` / `livestockSaleGate` refuse with `WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE` before cash or head move. | source-verified |
| Disease progression | `livestock-disease.ts#advanceHerdDisease` is called every Night from `advanceHerdForTick`, rolling a converted annual hazard and aging `daysRemaining`; detail runs use pen SEIR as the prevalence authority. | source-verified |
| Welfare | `livestock-welfare.ts#herdWelfare` scores space, housing, health, bedding, SCC, care and procedure history; feeds `welfarePremiumMultiplier` and `processorDeliveryAcceptance`. | source-verified |
| Dystocia roll | `livestock-husbandry.ts#dystociaAtCalving` runs at each natural calving from `advanceHerdForTick` (line ~1012); rolls `uniform(..., 'dystocia')`, can lose the calf and debit dam health. | source-verified |
| Dystocia "assist" | `manage_livestock action=parturition` → `lambingPrepFollowup` (`registry-livestock-followups.ts:1073`) writes `lambingKitReady` and charges 6,000¢, but **no engine reader consumes `lambingKitReady`** (only the invariant). | source-verified |
| Colostrum window | `livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS = 2`; `colostrumStatus` gates on `ageDays 0..2`; `recordHerdBirth` reserves 2 L/calf at calving. | source-verified |
| Colostrum reachable | `manage_livestock action=colostrum|give_colostrum|feed_colostrum` → `colostrumFollowup` → `giveColostrum`; refuses outside the window; `calvesMissed` feeds `colostrumMortalityInputs` → neonatal mortality. | source-verified |
| Missed colostrum effect | `colostrumMortalityInputs` returns `neonatalCover` < 1; `herdSufficiency` adds `neonatalMortality = share * (1 - cover) * 0.02` to the mortality rate. So a missed window actually raises death probability, not just a message. | source-verified |
| Vet call | `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` (reached via `manage_livestock action=call_vet`) requires a live vet script, clears disease (non-reportable) and posts an 8,000¢ veterinary/cash ledger entry. | source-verified |
| Vaccination | `vaccinateHerd` and health-programme `runHealthDiagnostic` require cold-chain `vaccineEfficacy`; vaccination coverage lowers disease hazard. | source-verified |

## Findings in this stage

- **F-01 (High)** — the `parturition (assist)` action (calf-pull/lambing kit)
  is a dead seam: it charges cash and sets `lambingKitReady`, but
  `dystociaAtCalving` never reads it, so assisting calving has no effect on
  dystocia probability or calf loss.
- **F-06 (Low)** — the prompt anchor
  `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#callVetLivestock`
  is an import, not a declaration; the live symbol is
  `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` wired through the
  `call_vet` action table.

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed (treat, colostrum, call_vet, parturition) | pass | source-verified |
| Reachable (vet script, cash, newborn window) | pass | source-verified |
| Executed (handler → engine → ledger) | pass except assist seam (F-01) | source-verified |
| Effective (colostrum mortality, withdrawal sale block, disease) | pass; dystocia assist not effective | source-verified |
| Observable / recoverable (codes, remaining ticks, enabling tool) | pass | source-verified |
| Settled / durable (vet fee, treatment records persist) | pass | source-verified |
| Repeatable | not probed | — |

**Stage outcome:** partially functional at source level; F-01 is a High
core-loop gap in the advertised calving-assistance path.

