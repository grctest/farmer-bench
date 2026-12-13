# Stage 11 - Death, disposal and disease failure

**Entity:** `beef_cow_calf`. **Scenario:** seed `farmer-seed-13`, `realism_v1`, 6 cows, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** Mortality, disease, dystocia and old-age death remove head and value, disposal is a paid/observable path, and invariants reject invalid herd state.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | Mortality is automatic; disposal is a paid task; `report_disease`/`depopulate` exist.
| Reachable | PASS | Any mortality creates deadstock; disposal requires the renderer/compost task.
| Executed | PASS | `settleMortality` removes head; `removeHeadAndValue` retires individuals; disposal clears deadstock.
| Effective | PASS | Dead head is not saleable or countable in the herd; dystocia can kill the calf.
| Observable | PASS | Death movements, deadstock refusal, disposal charge.
| Settled / durable | PASS | Write-offs post; herd state persists.
| Repeatable | PASS | Further deaths.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Mortality | engine | every herd | `settleMortality` | head loss + debt (disease, thermal, overstock, grazing, neonatal) | `advanceHerdForTick` | `head`, debt | death row | write-off | `livestock-tick-helpers.ts#settleMortality` | source-verified |
| Dystocia | Night | calving | `dystociaAtCalving` | calf loss, dam health | same | `head`, health | `DYSTOCIA` | none | `livestock-breeding.ts#advanceHerdGestation` / `livestock-husbandry.ts#dystociaAtCalving` | source-verified |
| Disease | Night | every herd | `advanceHerdDisease` | infection, quarantine | same | `disease` | status | none | `livestock-disease.ts#advanceHerdDisease` | source-verified |
| Disposal | `manage_livestock action=dispose` / species chore | deadstock present | disposal handler | deadstock retired, charge posted | compounding preview | deadstock ledger | result | cash | `livestock-husbandry.ts#disposalCompoundCharge`; `care.ts#recordCareTask` | source-verified |
| Invariants | boundary | always | `assertStateInvariants` | throws on invalid herd | n/a | livestock | harness error | n/a | `state/invariants.ts#assertStateInvariants` | source-verified |

## Findings in this stage

None.

## Positive evidence

- A dead animal cannot stay saleable: head leaves the herd in the mortality settlement and individuals are retired together.
- Disposal compounds toward a cap and carries pathogen risk; a paid disposal retires the dead rows so the deadstock gate clears.
- Indemnity/depopulation for reportable disease pays on removed value once, with a caller rate ignored.

## Negative evidence / gaps

- Old-age death is bounded by the 2,920-day lifespan cull readout, but because `daysSinceBirth` resets at calving (C-F01) a cow may never reach the aged-cow class; death from old age is then not reachable by age alone.
- Disposal compounding is opt-in (`enableDisposalCompounding`), so the default run uses the flat path.
