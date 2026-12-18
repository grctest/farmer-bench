# Stage 4 — Drench decisions (`manage_herd_work action=drench`)

**Stage verdict: Partially functional.** FEC is state-derived and caller overrides are correctly ignored; resistance, treatment records, withdrawal, product species checks and session completion are live. The reported `efficacy` has **no production effect** (HWM-04), the restricted-product/dose gate is bypassed (HWM-05), and the FEC programme interval can outlive FEC validity (HWM-06). All claims are **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Status | Exact source symbol | Evidence class | Notes |
| --- | --- | --- | --- | --- |
| Exposed | Pass (handler) | `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` `case 'drench'`, `#derivedFec` | source-verified | Reads `sessionId|session_id`, `product|product_id`; `fecEpg`/`daysSinceFec` are ignored and echoed in `ignoredArgs`. |
| Exposed (schema) | Fail | same + `src/farmbench/providers/prompt.ts#CORE_TOOL_ARGUMENTS` | source-verified | Provider schema exports `product_id` but no `kind`/`day`; cheat-sheet omits `action`/`product` (HWM-03). |
| Reachable | Pass | `src/farmbench/tools/registry/herd-work.ts#derivedFec`; `src/farmbench/engine/herd-work.ts#herdWorkCompletionGate` | source-verified | No FEC → `PRECONDITION_FAILED` with `enablingTool:'run_herd_diagnostic'`; due-day and crew-hour gates apply. |
| Executed | Pass | `src/farmbench/engine/herd-work.ts#runDrenchDecision` | source-verified | Validates product against `TREATMENT_PRODUCT_RULES` and species; computes `drenchEfficacy`, resistance delta, `recordTreatment`, session completion, `recordDirectHerdChore`. |
| Effective | **Fail for advertised effect** | `src/farmbench/engine/herd-work.ts#runDrenchDecision` (state spread at lines 566–573) | source-verified | Only `treatments` and resistance/product state change. `healthPct`, parasite burden and `deworm` care record are untouched; `efficacy` is report-only (HWM-04). |
| Compliance | **Fail** | `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision`, `#RESTRICTED_PRODUCTS`; `runDrenchDecision` | source-verified | Vet-script and dose-band gates are not called by the muster path (HWM-05). |
| Observable and recoverable | Pass | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified | `data` reports `withdrawalTicks`, `efficacy`, `resistanceRisk`, `note`, `residueTestedProducts`; sale gate propagates withdrawal to all seven outlets. |
| Settled and durable | Pass | `src/farmbench/engine/livestock-health.ts#recordTreatment`; `src/farmbench/engine/state/invariants-extra.ts#assertHerdWorkState` | source-verified | Treatment id `TRT-<herd>-<tick>-<sessionId>` is unique per session; resistance clamped `[0,1]`; withdrawal `startedTick + withdrawalTicks`. |
| Repeatable and economical | Partial | same | source-verified | One-time completion; seed-stable roll; paid cost is the 2,000¢ session fee plus possible overtime; product dose is not charged in either drench path. |

## Complete trace

**Public tool/action and exact schema (source-verified).** `manage_herd_work` `action|verb='drench'`, `sessionId|session_id`, `product|product_id`. `derivedFec` uses `herd.parasiteProgramme.fecEpg/lastFecYearIndex/lastFecDay` when present; otherwise the newest complete `healthProgramme` `fec` task with `result*1500` (`result` is a 0..1 draw from `runHealthDiagnostic`, `src/farmbench/engine/herd-health-programme.ts:264`). Caller `fecEpg`/`fec_epg`/`daysSinceFec`/`days_since_fec` are echoed in `ignoredArgs` and never used.

**Registration and availability predicate (source-verified).** Single order-116.1 entry, livestock domain, M/A/E, stock-operator gate; `derivedFec===null` → `PRECONDITION_FAILED` naming `run_herd_diagnostic`.

**Handler (source-verified).** `case 'drench'` calls `runDrenchDecision(state, sessionId, product, derived.fecEpg, derived.daysSinceFec, state.clock, seed)`. Success echoes `ignoredArgs`.

**Engine mutation (source-verified).** `runDrenchDecision`: session/kind/complete/gate/herd/product checks; `rule = TREATMENT_PRODUCT_RULES.find(productId===product)`; species mismatch → `PRODUCT_SPECIES_MISMATCH`; `outcome = drenchEfficacy({daysSinceFec, fecEpg, product, lastDrenchProduct, refugiaShare:0.1})` (`FEC_VALID_DAYS=60`, targeted if `daysSinceFec≤60 && fecEpg≥200`); resistance delta `+0.05` on risk, `-0.02` on efficacy≥0.9, else `+0.01`, plus `+0.02` on a seed roll `<0.1`, clamped `[0,1]`; `withdrawalTicks = rule.defaultWithdrawalTicks ?? 56`; `recordTreatment(herd.id, product, clock.ticks, withdrawalTicks, undefined, sessionId)`; writes `drenchResistance`, `lastDrenchProduct`, session completion, treatment, chore.

**Scheduler/Night caller (source-verified).** None completes a drench session automatically. Withdrawal is consumed by Night/all sale paths via `herd.treatments`, not by a drench-specific Night pass.

**Persisted state and invariants (source-verified).** `HerdWorkState.drenchResistance/lastDrenchProduct`, `HerdState.treatments`; `assertHerdWorkState` resistance bounds; `recordTreatment` validates group/product/tick/withdrawal and caps `animalIds` (unused by muster path).

**Observation/alert (source-verified).** Result data includes `efficacy`, `resistanceRisk`, `resistance`, `note`, `withdrawalTicks`, `residueTestedProducts`. `get_herd_status` publishes `drench.resistance/lastProduct`; `herdWithdrawalTicks`/`saleGateForHerd` feed `herdDecisionProjection.withdrawal` and `mineral.withdrawal`.

**Ledger/NAV settlement (source-verified).** 2,000¢ booking fee posted at schedule time (stage 2); no product/chemical inventory debit in either drench path (`src/farmbench/tools/livestock/registry-livestock-parasites.ts:146` charges a flat 1,500¢ fee and records a treatment). Withdrawal blocks live/product sales until `startedTick + withdrawalTicks` passes; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` is called by seven outlets (live sale, processing, cull, spot, product sale).

**Exact source symbols (source-verified).** `derivedFec`, `runDrenchDecision`, `drenchEfficacy`, `FEC_VALID_DAYS`, `TREATMENT_PRODUCT_RULES`, `recordTreatment`, `withdrawalTicksRemaining`, `checkLivestockSaleAllowed`, `livestockSaleGate`, `assessTreatmentPrecision`, `RESTRICTED_PRODUCTS`.

**Related findings.** HWM-03, HWM-04, HWM-05, HWM-06, plus doc drift HWM-08 (56-tick claim vs product-specific withdrawal).
