# Stage 5 - Health and biosecurity (best and worst)

**Status: Partially functional (source-verified).** Treatment records, withdrawal
clock, FEC/drench, fly control, disease progression, welfare and a paid vet visit
are live. The copper-toxicity chain is live but leaks between its per-head
withdrawal and the product-sale gate (SHP-02) and can re-fire nightly (SHP-01).

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Treatment persists with withdrawal | `manage_livestock action:treat`, `drench`, `call_vet` | `livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining` (`max(0, started + withdrawal - tick)`) | `herd.treatments[]` | `get_herd_status` withdrawal | sale gate | source-verified |
| Longest outstanding course blocks sale | sale outlets | `livestock-health.ts#checkLivestockSaleAllowed`; `livestock-cohorts.ts#saleGateForHerd`; `livestock-sale-gate.ts#livestockSaleGate` | treatments / individual stamps | gate `WITHDRAWAL_ACTIVE`/`COHORT_MIXED_WITHDRAWAL` | refused before cash/head | source-verified |
| Disease progresses nightly | tick | `livestock-disease.ts#advanceHerdDisease` -> `advanceHerdForTick`; per-head `livestock-cohorts.ts#advanceAnimalsSeir` via `livestock-detail-tick.ts#advanceHerdDetail` | `herd.disease`, individuals | `HERD_PREVALENCE` notice | mortality/health | source-verified |
| Welfare reflects condition | observation, sale | `livestock-welfare.ts#herdWelfare`, `#welfareIndex`, `#WELFARE_MINIMUM_STANDARD=50` | derived | `get_herd_status` band | processor floor, premium | source-verified |
| Copper overdose -> toxicity -> vet -> deaths -> withdrawal | `feed` (allowHazard), `minerals` | `livestock-nutrition.ts#assessCopperPoisoning`, `#applyCopperPoisoning`; `registry-livestock-followups.ts#mineralsFollowup` | dose stamps, individuals, treatments | copper band alert | vet 5,000 + 750/head; up to 20% deaths | source-verified |
| Paid vet visit is reachable and settles | `manage_livestock action:call_vet` | `engine/livestock/call-vet.ts#callVetLivestock` (8,000 c x standing, requires `issue_vet_script`) | ledger | cleared disease in result | `postLedgerEntry` + reputation | source-verified |
| Fly season pressure is not opt-in | tick | `programmePenalties` via `herdDiscipline` in the live tick | health | notices | health/mortality | source-verified |

## Trace

A treatment is written once with `startedTick + withdrawalTicks`; every sale
outlet re-derives the remainder with the same helper. For sheep the copper chain
adds per-head withdrawal stamps and `diseaseId: 'copper_toxicity'`, which then
progress through the generic SEIR table (`exposed -> infected -> recovered`, with
a 2% death draw while infected). A herd-level copper event (no individuals)
instead appends a group treatment, which the product-sale probe does see. The paid
vet visit clears `herd.disease` but does not clear per-head copper stamps.

## Findings

- **SHP-02 (High):** see stage 3 - per-head copper withdrawal is invisible to the
  product-sale withdrawal probe (`food-safety.ts#herdWithdrawalActive`).
- **SHP-01 (High):** see stage 3 - the Night copper dose repeats without a vet
  posting and can attribute sheep-mineral reserve to a cattle-mineral feed lot.
- **SHP-06 (Low):** `call_vet` clears the aggregate `herd.disease` but leaves
  per-head `diseaseId: 'copper_toxicity'` stamps and withdrawal in place, so the
  vet visit cannot resolve an individual-path copper event. Fix: on a copper
  diagnosis, clear withdrawal only through the clock (never early) but mark the
  visit as treating the per-head record; document the refusal in the result.
  Positive: the result names the remaining withdrawal. Negative: a non-copper
  disease is fully cleared as today.
