# Stage 11 — Death, disposal and disease failure

**Evidence class: `source-verified`. Runtime: `not re-probed`.**

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `manage_livestock action:depopulate|report_disease`, `euthanize_livestock`, `husbandry_task dispose`, `manage_predation`, disposal-compounding seam. |
| Reachable | PASS | Herd-gated; disposal fee/cash checks. |
| Executed | PASS | Mortality removes head and writes value down; death movements appended; disposal clock observable. |
| Effective | PARTIAL | Death removes head from inventory and saleable output; **authoritative gate lacks its own deadstock branch**; no carcass/indemnity value path in scope. |
| Observable / recoverable | PASS | `HERD_ATTRITION`, `DYSTOCIA`, `DISPOSAL_LATE`, `DISPOSAL_COMPOUND` notices. |
| Settled / durable | PASS | Proportional value write-down via `removeHeadAndValue`; fines posted once; state survives tick. |
| Repeatable / economical | UNVERIFIED | No probe; disposal compounding is `realism_v1`-gated (not the audited `standard` ruleset). |

## Full trace

| Trace element | Reality (source symbol, file:line) |
|---|---|
| Public tool / exact schema | `manage_livestock action:depopulate(reason)`, `report_disease(pathogen, standstillDays, severity)`, `euthanize_livestock` — `tools/livestock/registry-livestock-husbandry.ts` / `tools/registry/animal-care.ts:947+`; `husbandry_task dispose` — `animal-care.ts:219-226`. |
| Registration / availability | Herd-gated tools — `tools/livestock/livestock.ts:18-21`, `animal-care.ts:954-956`; `manage_predation` group — `tools/registry.ts:167`. |
| Dispatch | `invokeTool` — `runner/dispatcher.ts:798`. |
| Handler / engine mutation | Mortality: `settleMortality` → `updateLivestock` `head = max(0, head - mortality)` — `engine/livestock.ts:254-260`; value write-down `herdValueAfterMortality` → `applyMortalityWriteDown` → `removeHeadAndValue` — `livestock-health.ts:224-229`, `livestock-value.ts:128-176,195-200`; death movement append — `livestock-tick.ts:1174-1187`, dystocia death `:1196-1205`; individual death flags — `livestock-detail-tick.ts:259-279,365-390`. |
| Scheduler / Night caller | Night attrition notice from recorded deaths — `engine/livestock.ts:554-592`; `predationRisk` / `advancePredationNight` — `engine/predation.ts:264,525`; disposal compounding Night (realism_v1 only) — `livestock-husbandry.ts:1266-1364`; flat 15000¢ late-disposal fine path in `standard`. |
| Persisted state + invariants | `herd.movements` (bounded `HERD_MOVEMENT_CAP`), `herd.care.recentTasks`, `herd.individuals[].status='dead'`, `herd.valueCents`; invariants — `state/invariants-livestock.ts:123-162`, `state/invariants.ts:89`. |
| Observation / alert | `HERD_ATTRITION` — `livestock.ts:580-590`; `DISPOSAL_LATE`, `DISPOSAL_COMPOUND` — `livestock-husbandry.ts:1100-1170,1345-1360`; enabling tool for deadstock — `livestock-sale-gate.ts:66-79`. |
| Ledger / NAV | `removeHeadAndValue` zeroes value at zero head (`livestock-value.ts:149-171`); fines `fines`/`cash` (`livestock-sale-gate.ts:197-205`, `livestock-husbandry.ts:1288-1309`); scoring reads surviving herd via `livestockNavValueCents` — `zone-observability.ts:304`. |

## Assessment of the prompt's specific questions

- **Death removes animal from inventory and saleable output?** Yes — head decremented and value written down in the same step; dead individuals flagged in detail mode. `source-verified`.
- **`assertStateInvariants` prevents a dead animal being sold/counted?** Partially — invariants validate bounded movements and non-negative reserves, but dead-sale prevention lives in handler-level checks (`registry-livestock.ts:1546-1567`) and gate scope (`saleGateForHerd` with `animalIds`), not in `assertStateInvariants` itself; the authoritative gate never returns `DEADSTOCK_NOT_SALEABLE` (BC-08). `source-verified`.
- **Diseased/withdrawn animal cannot be rerouted through a live-sale outlet?** Yes — unified gate is called by all identified outlets (see stage 5). `source-verified`.
- **Disposal observable and settles carcass/indemnity exactly once?** Disposal is observable (`disposalClock`, notices); a one-time `livestockEvasionFines` marker prevents duplicate evasion fines (`livestock-sale-gate.ts:184-224`). No cow-calf carcass/indemnity value path is implemented in `standard` scope; depopulation indemnity belongs to reportable-disease paths (`engine/livestock-reportable.ts`, out of this entity's normal loop). `source-verified`.

## Findings

- **BC-08 (Medium)** — deadstock code advertised but not returned by the authoritative gate; see stage 5. Fix: add a `DEADSTOCK_NOT_SALEABLE` branch in `engine/livestock-sale-gate.ts#livestockSaleGate` checking `animalIds` against `herd.individuals[].status==='dead'`/`healthStatus==='dead'` before the certificate check.
- No money-mint from death: `removeHeadAndValue` rejects a broken balance with `RangeError` (`livestock-value.ts:151-159`).

## Regression scenarios

- Positive: a dystocia-at-calving loss appends one `death` movement, zeroes the calf's value share, and produces a `DYSTOCIA` + attrition notice; `husbandry_task dispose` clears the disposal clock with one 2500¢ posting. (Proposed.)
- Negative: `manage_livestock action:sell animalIds:[<dead id>]` → `DEADSTOCK_NOT_SALEABLE` at the handler today; after fix the same rejection should come from `livestockSaleGate` for any new outlet. (Proposed.)
