# Stage 05 — Health and biosecurity: best and worst

Evidence class: `source-verified` (2026-12-28). Verdict: **Fully functional (source)**.

## What is expected

FAMACHA drenching, scrapie ID tagging, paddock rest, and prompt vet care with full withdrawal compliance keep sheep alive. Ignored parasites, no ID and a copper overdose are the worst path. Treatments persist; withdrawals block lamb, wool and cull sales; `advanceHerdDisease` progresses disease; `herdWelfare` reflects condition; the copper toxicity path is live end to end.

## Evidence matrix

| Gate | Observation | Source symbol | Evidence |
|---|---|---|---|
| Exposed | `manage_livestock` actions: `famacha_score` (→`fec_test`), `scrapie_tag` (→`tag_id`), `call_vet`, `treat`, `fly_control`, `fertility` | `registry-livestock.ts` `MANAGE_LIVESTOCK_ACTIONS`; description | source-verified |
| Exposed | `husbandry_task` actions `deworm`, `vaccinate`, `foot_trim`, `vet`; `manage_herd_work` drench/hoof/weigh | `animal-care.ts`; `herd-work.ts` | source-verified |
| Reachable | `recordTreatment` validates group/product/start tick/withdrawal ticks and caps animal ids at 100 | `src/farmbench/engine/livestock-health.ts:154` | source-verified |
| Reachable | `callVetLivestock` requires a live vet script (`vetScriptFor`); rejects full-health, reportable disease, insufficient funds | `src/farmbench/engine/livestock/call-vet.ts:24` | source-verified |
| Executed | `treat`, `drench`, `fec_test`, copper dose and deworm `CARE_TASK_SPECS` write `TreatmentRecord`s and post ledger fees (`veterinary` / `cash`) | `registry-livestock.ts`; `registry-livestock-parasites.ts` | source-verified |
| Executed | `withdrawalTicksRemaining = max(0, startedTick + withdrawalTicks − currentTick)`; `checkLivestockSaleAllowed` blocks the longest outstanding course | `livestock-health.ts:185` | source-verified |
| Executed | `saleGateForHerd` (inside `livestockSaleGate`) returns `WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE`; every outlet funnels through the gate | `livestock-sale-gate.ts:670` | source-verified |
| Executed | `advanceHerdDisease` runs on the Night path; `herdQuarantined` blocks movement and sale | `livestock-disease.ts:220`; `livestock-tick.ts` | source-verified |
| Executed | `deriveClinicalSick` flags a hard `CLINICAL_SICK_CODE` refusal from persisted state | `livestock-health.ts`; `livestock-sale-gate.ts:521` | source-verified |
| Effective | `herdWelfare` scores from persisted health/condition/bedding/reserve; `WELFARE_MINIMUM_STANDARD=50` gates processor acceptance and discount | `livestock-welfare.ts:93`; `livestock-processing.ts:521` | source-verified |
| Effective | Copper 28-day withdrawal is in `applyCopperPoisoning` and blocked at sale; copper mortality is applied at dose and via nightly dose stamps | `livestock-nutrition.ts:790–900` | source-verified |
| Observable | `get_herd_status` publishes `withdrawal` (cause/ticks), `welfare`, `healthPct`, disease; `buildObservation` publishes herd alerts (`copper-risk`, pre-feed copper inventory, quarantine) | `observe-views.ts` `herdWithdrawalClocks`; `observe-alerts.ts` | source-verified |
| Settled | Vet/treat/drench fees post once to the ledger (copper: `veterinary` 5,000 + 750/head); mortality settles head and book value | `postLedgerEntry`; `settleMortality` | source-verified |
| Durable | Treatment records, quarantine and disease persist on the herd and survive the next tick/year boundary; `assertStateInvariants` validates vaccination/withdrawal caps | `invariants-livestock.ts` | source-verified |
| Repeatable | Withdrawal countdown reaches 0 and sale re-enables; quarantine day passes; disease clear/`call_vet` recovers | `livestock-health.ts`; `call-vet.ts` | source-verified |

## Best versus worst

- **Best:** `fec_test`/`famacha_score` (2,500 c) → `drench` (1,500 c, 48-tick withdrawal, resistance accumulator) when burden ≥200 EPG, `scrapie_tag` (`tag_id` 600 c, persists `animalTag`), rested paddocks (decays `parasiteLoad`), `call_vet` for a sick animal, full withdrawal compliance before sale.
- **Worst:** no drench → worms/parasite pressure; no ID tag → no animalTag in compliance/journal; feeding `mineral-mix` with `allowHazard:true` → copper dose → up to 20% dead, 28-day withdrawal, 5,000 + 750/head vet bill. The observation warns before the feed via `mineral:copper-inventory:`.

## Findings

None open in this stage. SH-02 (copper pre-feed alert) is resolved in current source.

## Required verification

A fixed-seed probe should show: (a) a `manage_livestock action=drench` writes a treatment and blocks a sheep sale for 48 ticks; (b) a copper dose posts the vet ledger once and blocks sale for 112 ticks; (c) `call_vet` without a vet script returns `VET_SCRIPT_REQUIRED` without charging.
