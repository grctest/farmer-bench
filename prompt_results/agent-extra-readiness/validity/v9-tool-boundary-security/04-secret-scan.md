# Stage 4 — Secret scan

Does `secretExposureScan` find a real credential value in a public payload?

**Source-verified [S].** `src/farmbench/validity/capabilities.ts#secretExposureScan:108-120` serializes `payloads` and returns the unique supplied `secrets` whose values appear as substrings (`:112-118`). The doc comment at `:227-228` requires real credential *values*, not variable names. `#capabilityEnforcementReport:241-244` calls it with `input.publicPayloads ?? []` and `input.secrets ?? []`.

**Runtime probes [R]:** `secretExposureScan([{note:'my key is sk-live-123'}], ['sk-live-123'])` → `['sk-live-123']`; `capabilityEnforcementReport({declaredToolsOnly:true, publicPayloads:[{note:'sk-live-123'}], secrets:['sk-live-123']})` → `exposedSecrets:['sk-live-123']`, `pass:false`. The scan works when given real values.

**What is broken [S/R].** Caller chain: `collectAutomatedValidityEvidence` (`evidence.ts:114-142`) accepts optional `secrets`/`publicPayloads` but `runSelfCheck:209` and `runCollection:364` call it with **no arguments**, so both default to `[]`. `scripts/validity-gates.ts` has no `--secret`/`--public-payload` flag. Probe: `collectAutomatedValidityEvidence().v9.exposedSecrets` was `[]`. Therefore a real credential leaked into a published artifact cannot fail V9 in any shipped path — the scan runs against an empty secret list.

**Fix.** Add CLI flags (or read from the operator environment) to supply real secret values and public artifacts to `collectAutomatedValidityEvidence`, and fail closed when a publication path provides none.
