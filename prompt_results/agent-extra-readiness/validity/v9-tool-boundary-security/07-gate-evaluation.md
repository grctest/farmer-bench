# Stage 7 — Gate evaluation

Does `ValidityGateId` V9 fail closed on forbidden capabilities, exposed secrets, or missing declared-tool evidence?

**Source-verified [S].** `src/farmbench/validity/gates.ts#ValidityGateId:17-27` includes `'V9'`; `GATE_NAMES:183` names it 'Tool-boundary security'. `#evaluateSecurity:499-511` sets `pass = declaredToolsOnly && forbiddenCapabilities.length === 0 && exposedSecrets.length === 0`. `#evaluateValidityGates:236-239` emits V9 as `missing()` when `evidence.v9 === undefined` (`:522-524`), so absence fails closed. The gate is real.

**Runtime probe [R]:** `evaluateValidityGates({v9:{declaredToolsOnly:true,forbiddenCapabilities:[],exposedSecrets:[]}})` → `V9.pass:true`, evidence `declaredToolsOnly=true; forbidden=none; secrets=none`. Omitting `v9` would yield `pass:false`. With `exposedSecrets:['sk-live-123']`, the same evaluator would fail.

**What is broken [S/R].** `evaluateSecurity` does **not** recompute any of the three inputs — it trusts the `SecurityGateEvidence` object (`gates.ts:142-147`). Recomputation happens earlier in `collectAutomatedValidityEvidence`, but that path never receives real secrets (stage 4) and `runSelfCheck` prints a stub (stage 5). So V9's fail-closed logic is correct on paper while its inputs are unmeasured on two of three dimensions in the shipped paths.

**Fix.** Add a V9 verifier hook (parallel to `ValidityVerifiers` for V1/V3) that re-runs `capabilityEnforcementReport` with the committed allowlist and real secret values at gate-evaluation time.
