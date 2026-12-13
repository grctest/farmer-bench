# Stage 11 - Death, disposal and disease failure

**Entity:** `layer`. **Scenario:** 60 hens, seed `farmer-seed-11`, `realism_v1`, 365 days (chosen, not simulated). Source-verified.

**Stage verdict: Fully functional.** Mortality settles head and book value through one path, HPAI depopulation removes the herd and pays indemnity from source truth once, control-zone sale blocks exist, and invariants reject invalid poultry state.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | Depopulate action, disposal via `remove_manure`/deadstock path; `assertStateInvariants` runs at the run boundary.
| Reachable | PASS | Requires a reportable standstill for depopulation; ordinary mortality needs no action.
| Executed | PASS | `settleMortality` removes integer head with debt; `removeHeadAndValue` for depopulation; `depopulateFollowup` posts indemnity.
| Effective | PASS | Dead head leaves herd and saleable output; depopulated herd is removed; control zone blocks movement/sale.
| Observable | PASS | `DEPOPULATION_ORDER` notice, death movements, deadstock sale refusal.
| Settled / durable | PASS | Mortality write-off and indemnity post once; herd state persists.
| Repeatable | PASS | Further deaths and a second depopulation call on another herd work.

## Trace

| Step | Tool/action and schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation | Ledger / NAV | Exact symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Background mortality | engine | every herd | `settleMortality` | integer head loss + debt from daily loss, disease, thermal, overstock, predation | `advanceHerdForTick` | `head`, `tickMortalityDebt`, death movement | death rows | write-off | `livestock-tick-helpers.ts#settleMortality` | source-verified |
| HPAI order | `report_disease` | livestock owned | `reportDiseaseFollowup` -> `orderStandstill` | quarantine, 6.2-mile control zone | n/a | `herd.disease.controlZoneMiles` | standstill status | none | `livestock-reportable.ts#orderStandstill` | source-verified |
| Depopulate | `depopulate {head or all, reason}` | reportable standstill | `depopulateFollowup` | `removeHeadAndValue`, ledger write-off + indemnity | n/a | herd removed/reduced; deadstock none | notice | cash/gov_payments at `DEPOPULATION_INDEMNITY_RATE` | `registry-livestock-followups.ts#depopulateFollowup` | source-verified |
| Control zone | sale/movement gates | any herd inside radius | `insideControlZone` | refuses movement/sale | n/a | reads persisted radius | gate code | none | `livestock-reportable.ts#insideControlZone` | source-verified |
| Invariants | run boundary | always | `assertStateInvariants` -> `assertLivestock` + `assertPoultryState` | throws on invalid batches, negative molt, duplicate ids, missing broiler age | n/a | whole state | harness error | n/a | `state/invariants-livestock.ts#assertPoultryState` | source-verified |

## Findings in this stage

None specific. (Natural HPAI does not auto-order the catastrophe; see L-F04 in Stage 5.)

## Positive evidence

- Indemnity is `round(valueRemovedCents * DEPOPULATION_INDEMNITY_RATE)`, with `indemnityRate` echoed as an ignored argument; a caller cannot set it.
- A movement-evasion marker forfeits the indemnity (`movementEvasionFromHerd`), so the unreported-movement escape is priced rather than free.
- `depopulate` refuses a missing head count instead of defaulting to all head; `all: true` is the explicit spelling.
- A dead or depopulated hen cannot remain in inventory: head is removed in the same operation and the herd record is dropped at zero head.

## Negative evidence / gaps

- `insideControlZone` requires a caller-supplied `distanceMiles`; the engine does not derive premises distance, so the zone is only enforced where a caller/mainline passes a distance.
- Disposal of routine dead stock is a paid task; compounding is opt-in via `enableDisposalCompounding` (off by default), but the always-on charge toward the cap remains.
