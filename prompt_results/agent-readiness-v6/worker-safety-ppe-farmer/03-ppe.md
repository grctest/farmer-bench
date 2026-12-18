# Stage 3 — PPE

**Stage verdict: Fully functional.** `buy_ppe` is registered once, provider-visible, phase M/A/E, and calls the engine `buyPPE` with integer quantity, a closed SKU table, per-line cost, a 12-line cap and once-per-SKU merging. The resulting `ppeHazardFactor` is consumed by the Night injury roll (WSP-4) and by binding gates (generic machine PPE and the spray-specific `applicator_respirator`). No source-level defect found on this stage.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Status |
|---|---|---|---|
| `buy_ppe` registered at order 97, domain `compliance`, M/A/E, with `ppeId` and `quantity` keys | `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` (line 961); `input-schema-fallbacks.json#tools.buy_ppe` = `['action','ppeId','ppe_id','quantity']` | source-verified | pass |
| Closed item authority: 7 SKUs with published cost/hazard factor | `src/farmbench/engine/labour-compliance.ts#PPE_PROFILES` (line 133) | source-verified | pass |
| Integer quantity ≥1, unknown SKU rejected, cash check, 12-line cap, merge by SKU | `labour-compliance.ts#buyPPE` (lines 487–560), `#MAX_PPE_LINES` (line 118) | source-verified | pass |
| Strongest stocked line scaled by allocated units / employed headcount; clamp to [0.2,1] downstream | `labour-compliance.ts#ppeHazardFactor` (line 185), `#usablePPEQuantity` (line 173) | source-verified | pass |
| Hazard factor is read by the Night labour injury roll | `src/farmbench/engine/labor-system.ts#rollInjury` line 262 (`ppeStatus(state).factor` → `safetyIncidentRate` / `ergonomicInjuryRate`) | source-verified | pass |
| Spray binding requires `applicator_respirator` stock; caller `ppe` ignored and echoed | `src/farmbench/tools/registry-work-order-activation.ts` lines 513–532; `labour-compliance.ts#sprayPPEStocked` (line 214) | source-verified | pass |
| Machine-work binding requires any effective PPE factor < 1 for hired operators | `registry-work-order-activation.ts` lines 490–512 | source-verified | pass |
| Confined-space harness gate accepts stocked `fall_harness` (or persisted harness lot) | `src/farmbench/engine/bin-entry.ts#resolveBinEntrySafety` lines 80–85; `PPE_PROFILES.fall_harness` (hazard 1) | source-verified | pass |
| Status readouts disclose PPE stock/allocation/factor and enabling tool | `observe.ts#get_safety_status` lines 1456–1479; `compliance.ts#get_labour_compliance_status` lines 1004–1008 | source-verified | pass |
| Invariant validates known SKU ids and integer non-negative stock | `src/farmbench/engine/state/invariants-extra.ts` lines 428–437 | source-verified | pass |
| Purchase posts balanced `equipment` debit / `cash` credit and recomputes cash | `labour-compliance.ts#buyPPE` lines 531–549; `ledger.ts#postLedgerEntry` (line 150) | source-verified | pass |

## Complete trace

**Public tool / action + schema.** `buy_ppe`, `compliance` domain, `action: 'buy_ppe'`, phase `M/A/E`; provider keys `action`, `ppeId`/`ppe_id`, `quantity`. `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts` line 354) mirrors declared snake aliases, and the handler independently reads both spellings via `stringArgAny(input,'ppeId','ppe_id')` (`compliance.ts` line 971). Source-verified.

**Registration and availability predicate.** `registry.ts#TOOL_REGISTRY` (line 844) builds the generated closed schema from `input-schema-fallbacks.json#tools.buy_ppe` through `fallbackInputSchema` (line 435) and `mutationToolArgKeys` (line 392): `ppeId` survives because "ppe" appears in the description, `quantity` because "quantity" appears. No `available`/`prerequisite` gate; `availableToolsForState` (line 1054) admits it in M/A/E. Source-verified.

**Handler.** `compliance.ts` lines 967–985: reads `ppeId`/`quantity`, calls `buyPPE(state, id, qty, clock)`, returns cost and useful quantity or the engine code with no state change. Source-verified.

**Engine mutation.** `labour-compliance.ts#buyPPE`: merges into `extendedSystems.labourCompliance.ppe`, posts the ledger entry, sets `finance.cashCents` from `accountBalanceCents`. Source-verified.

**Scheduler / Night caller.** `labor-system.ts#rollInjury` line 262 reads `ppeStatus(state).factor`; `scheduler/index.ts#operatorQualifiedForOperation` does not itself price PPE, but `registry-work-order-activation.ts` (lines 490–532) applies the PPE gates at booking. `advanceLabourComplianceNight` (called at `labor-system.ts` line 556) leaves PPE stock untouched. Source-verified.

**Persisted state and invariants.** `extendedSystems.labourCompliance.ppe: PPEStock[]` bounded at 12 lines; `invariants-extra.ts` lines 408–437 validates caps, known ids and integer quantities; hub `invariants.ts#assertStateInvariants` (line 127). Source-verified.

**Observation / alert.** `get_safety_status` publishes `ppe`, `ppeStock`, `ppeFactor` via `ppeStatus`, plus `enablingTool: 'buy_ppe'`; `get_labour_compliance_status` publishes `ppe`, `ppeAllocation`, `ppeHazardFactor`; rejection `PPE_REQUIRED` names `buy_ppe` as enabling tool. Source-verified.

**Ledger / NAV settlement.** Cost posts `equipment` debit / `cash` credit. Scoring (`engine/scoring.ts#scoreFarmRun`, line 1291) reads cash from the ledger; the persona bears the cost (PPE lines are not separately valued in NAV — a deliberate expense, not a mint). Source-verified.

**Exact source symbols (index):** `tools/registry/compliance.ts#complianceToolEntries`; `engine/labour-compliance.ts#buyPPE#ppeHazardFactor#usablePPEQuantity#ppeStatus#sprayPPEStocked#PPE_PROFILES#MAX_PPE_LINES`; `engine/labor-system.ts#rollInjury`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder`; `engine/bin-entry.ts#resolveBinEntrySafety`; `engine/state/invariants-extra.ts`; `engine/ledger.ts#postLedgerEntry`.
