# Stage 5 - Health and biosecurity: best and worst

**Entity:** `beef_cow_calf`. **Scenario:** seed `farmer-seed-13`, `realism_v1`, 6 cows, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** Treatment/withdrawal, disease progression, welfare, dystocia, calving assistance and the two-day colostrum window are all live and consequential; vet fees settle through the ledger.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `treat`, `call_vet`, `parturition (assist)`, `colostrum`, `report_disease`, health programme tools. |
| Reachable | PASS | Direct chores on an owned herd; assistance during a calving window. |
| Executed | PASS | `recordTreatment`, `advanceHerdDisease`, `dystociaAtCalving`, `recordHerdBirth`, `giveColostrum`, `callVetLivestock`. |
| Effective | PASS | Withdrawal blocks calf/cull sale; dystocia can lose the calf and hurt the dam; missed colostrum raises neonatal mortality.
| Observable | PASS | `DYSTOCIA` notice, colostrum status (`newborns > calvesFed`), withdrawal countdown, welfare band.
| Settled / durable | PASS | Treatment records, colostrum state, care stamps persist; vet fee posts once.
| Repeatable | PASS | Further calvings and treatments.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Calve | Night | bred cow | `advanceHerdGestation` + `dystociaAtCalving` | head + litter, breeding open, dystocia outcome | `advanceHerdForTick` | `breeding`, `head` | `DYSTOCIA` notice | none | `livestock-breeding.ts#advanceHerdGestation` | source-verified |
| Birth stamp | Night | calved | `recordHerdBirth` | `colostrum.newborns`, `lastBirthDay` | same | `herd.colostrum` | newborn head | none | `livestock-nutrition.ts#recordHerdBirth` | source-verified |
| Colostrum | `manage_livestock action=colostrum` | within 2 days | `giveColostrum` | reserve down, `calvesFed` up | neonatal mortality input | `herd.colostrum` | status | none | `livestock-nutrition.ts#giveColostrum`; `#COLOSTRUM_WINDOW_DAYS` | source-verified |
| Treat | `treat` | livestock owned | husbandry handler | `recordTreatment` | n/a | `herd.treatments` | withdrawal view | cost | `livestock-health.ts#recordTreatment` | source-verified |
| Withdrawal | sale | sale paths | unified gate | refuse | n/a | ticks remaining | cause | none | `livestock-health.ts#withdrawalTicksRemaining` | source-verified |
| Vet | `call_vet` | livestock owned | `callVetLivestock` | fee from posted ledger | n/a | care `vet` | result | vet/cash | `registry-livestock-husbandry.ts#callVetLivestock` | source-verified |
| Welfare | Night/sale | every herd | `herdWelfare` | score/band | tick + sale | health | band | premium | `livestock-welfare.ts#herdWelfare` | source-verified |

## Findings in this stage

None.

## Positive evidence

- The colostrum window is enforced from the persisted birth stamp: `windowOpen` is false when there is no birth or when the birth is ahead of the clock or older than 2 days, and `colostrumMortalityInputs` turns a low cover into neonatal mortality.
- Dystocia is a real risk roll with a notice and possible calf loss; a severe pull can cost the dam health.
- Withdrawal is enforced on both calf and cull-cow outlets through the unified gate.

## Negative evidence / gaps

- Colostrum is auto-banked at calving (2 L per calf), so a cow-calf herd does not need a dairy to have a reserve; the management decision is whether to feed it within the window, and a missed window reduces cover.
- `giveColostrum` does not cap `calves` by already-fed calves, but the reserve capacity check prevents over-feeding; the cover ratio is capped at 1, so no over-cover is minted.
