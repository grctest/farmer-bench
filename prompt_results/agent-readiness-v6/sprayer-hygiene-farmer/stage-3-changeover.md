# Stage 3 — Changeover

Cross-load residue detection, priced cleanout, the changeover refusal, and the explicit
`uncleanOverride` path into contamination and efficacy.

Evidence basis: seed: none drawn (source-only audit; no dispatcher probe authorized) · rulesetId: realism_v1 · opening scenario: standard · horizon: 365 days (1,460 ticks)

## Surface traced

| Element | Public tool/action and exact schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Incompatible residue detection | `spray_field` booking | `spray_field` entry `order 15`, `field_work`, `M/A/E`; machine id is `machineId`/`machine_id` or `implementId`/`implement_id` | `createSprayWorkOrder` | `changeoverReason(state, sprayerMachineId, productId)` compares the incoming `productMode` with the machine's persisted `residueMode`; different modes return `UNCLEANED_CHANGEOVER` | booking only | reads `SprayerHygieneState.machines[].residueMode` | refusal code in the tool result | none | `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason`, `#sprayChangeoverRefusal`; `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder` | source-verified |
| Priced cleanout | `manage_sprayer action=clean`, arg `machineId`/`machine_id` | same single entry | case `clean` → `cleanSprayer` | charges the fixed `CLEANOUT_COST_CENTS` (4,000) when `state.finance.cashCents` covers it; strips `residueProductId`/`residueMode`/`loggedYearIndex`/`loggedDay` from that one machine; stamps `lastCleanoutYearIndex/Day`; recomputes `contaminationByField` as the strongest remaining machine debit per field and zeroes that machine's `contaminationByMachine` map | none (agent action) | `SprayerHygieneState`; invariant caps and known-product check | status shows `lastCleanoutDay`; residue alert disappears | debit `crop_protection` 4,000, credit `cash` 4,000 | `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer`, `#CLEANOUT_COST_CENTS`, `#withoutMachineResidue` | source-verified |
| Override into contamination | `spray_field` with `uncleanOverride:true`/`unclean_override:true` | key is in the spray schema | `createSprayWorkOrder` stores `uncleanOverride` on `WorkOrderEffectData`; completion `applySprayWorkOrder` calls `recordContamination(settled, fieldId, clock, seed, machineId)` | 45% Bernoulli roll on `spray.hygiene`; on a hit adds `0.06 + 0.08·u` efficacy debit, capped at `CONTAMINATION_EFFICACY_CAP` 0.2, per field and per machine | completion | `contaminationByField`, `contaminationByMachine`; invariant bounds the field map 0..0.2 | `manage_sprayer status` shows the debit; no notice is emitted | none directly; feeds `sprayEfficacyMultiplier` | `src/farmbench/engine/sprayer-hygiene.ts#recordContamination`, `#contaminationFactor`, `#CONTAMINATION_EFFICACY_CAP`; `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` | source-verified |
| Efficacy consumption | agronomy daily quality and spray completion | n/a | `sprayEfficacyForField`; `applySprayWorkOrderCore` | `sprayEfficacyMultiplier = storageEfficacyFactor × (1 − contaminationFactor)`; feeds `fieldPestQuality` and spray damage/seedbank | agronomy tick | reads field contamination (no machine at the agronomy call site) | `weedRisk` shows resistance, not contamination | indirectly yield/pest quality | `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`; `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (line ~1065) | source-verified |
| Residue clearing on lay-up | `lay_up_machine` / Night lay-up | machinery tool | `drainSprayerForLayUp` | clears residue and contamination for that machine without a separate cleanout charge (lay-up costs `MACHINE_LAY_UP_COST_CENTS` 8,500) | `createMachinerySystem` Night pass; `machinery-logistics` tool | same hygiene state | `SPRAYER_BOOM_DRAINED` notice | lay-up ledger posting | `src/farmbench/engine/machinery-system.ts#drainSprayerForLayUp` call site; `src/farmbench/engine/sprayer-hygiene.ts#drainSprayerForLayUp` | source-verified |

## Behaviour verified against the brief

- **Incompatible residue detection** compares mode classes only, so two distinct fungicides
  share the `fungicide` mode and do not require a changeover.
- **Fixed cleanout cost / cash gate / residue clearing** are all as advertised; the cash gate
  reads `state.finance.cashCents` and refuses with `INSUFFICIENT_FUNDS`.
- **Override is not silent:** FAILS. The booking result carries no warning, the contamination
  roll emits no notice, and a failed roll is indistinguishable from an override that never
  happened. The only feedback is a later `manage_sprayer status` read.
- **Retries after cleaning work:** works at booking time. After `clean`, `residueMode` is gone,
  so the same booking passes.
- **Failed bookings do not leak violations:** FAILS. `applySprayLabelChecks` mutates the state
  before `createOperationWorkOrder` and `maybeActivateCropWorkOrder`; a later refusal returns
  that mutated state, so recorded `spray_label`/`spray_drift`/... violations persist even
  though no order ran (SHF-13).
- **Re-check at activation:** FAILS. `changeoverReason` is referenced only from
  `createSprayWorkOrder`. `activateOperationWorkOrder` re-checks label blocks but never the
  changeover, so a queued order can bind a machine that acquired an incompatible residue in
  the meantime, complete, and silently overwrite it (SHF-03).
- **Bypass without override:** omitting `machineId`/`implementId` at booking skips the gate
  entirely; the order can then bind a machine at activation and complete with
  `uncleanOverride` false, so no contamination is rolled at all (SHF-03).

## Gate assessment

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Pass | `manage_sprayer` and `spray_field` each registered once; `uncleanOverride` is in the spray schema. |
| Reachable | Partial | Cleaning and booking are reachable; the changeover gate is skippable by omitting the machine id. |
| Executed | Partial | Cleanout and contamination mutate state through real handlers; the activation path never re-validates. |
| Effective | Partial | Contamination feeds efficacy, but it is uncapped by any sale/harvest refusal (SHF-05) and reads a different machine identity than it writes (SHF-18). |
| Observable and recoverable | Partial | Status exposes residue and contamination; no notice on override; clean is the recovery path and works. |
| Settled and durable | Partial | Cleanout posts once per call; a replay after cleaning charges again (no once-key), unlike rinsate's per-machine/day id. |
| Repeatable and economical | Fail | Cleaning is optional and dominated: never registering or using the override avoids the 4,000-cent cost with only a small bounded efficacy risk (SHF-02). |

## Findings touching this stage

- **SHF-03 (High)** changeover is not re-checked at activation/resume and is bypassable by
  omitting the machine id at booking.
- **SHF-04 (High)** `uncleanOverride` and the contamination roll are silent.
- **SHF-13 (Medium)** a rejected booking still commits recorded label violations.
- **SHF-18 (Medium)** the residue writer and the efficacy reader use different machine ids.
- **SHF-01 (Critical)** a second registration erases the per-machine contamination map.
- **SHF-02 (High)** unregistered machines bypass the gate and hygiene has no economic reward.
