# Findings and fixes — V9 tool-boundary security

Severity order: Critical → High → Medium → Low. **[S]** source-verified caller chains; **[R]** runtime-probed (`/tmp/opencode/fb023/probe.out`). No source edited.

---

## F1 — High: secret scan never receives real secrets in any shipped path [S/R]

**File/symbol:** `src/farmbench/validity/capabilities.ts#secretExposureScan:108-120` and `#capabilityEnforcementReport:241-244`. `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence:114-142` accepts optional `secrets`/`publicPayloads` but `scripts/validity-gates.ts#runSelfCheck:209` and `#runCollection:364` call it with no arguments; no CLI flag exists.

**Probe [R]:** direct call with `secrets:['sk-live-123']` and a payload containing it → `exposedSecrets:['sk-live-123']`, `pass:false`; `collectAutomatedValidityEvidence().v9.exposedSecrets` → `[]`.

**Impact:** a real credential in a public payload cannot fail V9 in the release paths.

**Fix:** add CLI/env inputs for real secret values and public artifacts, and fail closed when a publication path supplies none.

---

## F2 — High: `assertSeedDisclosure` and `promptParityGate` are unreachable [S/R]

**File/symbol:** `src/farmbench/validity/disclosure.ts#assertSeedDisclosure:38`, `#promptParityGate:89`; callers only `tests/unit/validity/scoring-validity.test.ts:302-317`. No caller in `publish-gate.ts`, `validity-gates.ts` or `cli.ts`.

**Probe [R]:** `promptParityGate([],[])` → `compared:0`, `pass:true`.

**Fix:** wire both into `evaluatePublicationGate`; make zero-comparison parity fail.

---

## F3 — Medium: self-check prints a stub `capabilities` V9 record [S/R]

**File/symbol:** `scripts/validity-gates.ts#runSelfCheck:205-207` calls `capabilityEnforcementReport({declaredToolsOnly:true})` — no lists, no secrets. `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport:252-253` honors the legacy boolean when lists are absent. `release.v9` in the same artifact is measured (`evidence.ts:127-140`).

**Probe [R]:** printed `capabilities → {declaredToolsOnly:true, forbiddenCapabilities:[], exposedSecrets:[], pass:true}`.

**Fix:** set `capabilities = evidence.v9` and delete the stub construction.

---

## F4 — Medium: `evaluateSecurity` trusts its evidence object [S/R]

**File/symbol:** `src/farmbench/validity/gates.ts#evaluateSecurity:499-511` reads the three `SecurityGateEvidence` fields directly; no V9 verifier hook exists in `ValidityVerifiers:93-100` (only V1/V3 hooks).

**Probe [R]:** a stub object passed to `evaluateValidityGates` produced `V9.pass:true`.

**Fix:** add a V9 verifier that recomputes the boundary and secret scan at gate time.

---

## F5 — Low: declared allowlist is the registry itself [S]

**File/symbol:** `src/farmbench/validity/evidence.ts:127-128` uses `providerVisibleTools()` as the declared list; there is no independent committed tool manifest (unlike `api-manifest.json`, `lat.md/public-api.md:7`).

**Fix:** commit a tool allowlist and compare `exportToolSchemas()` against it.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Real secrets never supplied to V9 scan [S/R] |
| F2 | High | Seed-disclosure/parity helpers unreachable; empty parity passes [S/R] |
| F3 | Medium | Self-check prints stub `capabilities` alongside measured `release.v9` [S/R] |
| F4 | Medium | V9 gate trusts evidence booleans, no recompute hook [S/R] |
| F5 | Low | Declared allowlist is the registry itself [S] |
