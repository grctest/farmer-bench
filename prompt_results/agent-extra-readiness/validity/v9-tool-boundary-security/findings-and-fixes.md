# Findings and fixes — V9 tool-boundary security

**Verdict:** PARTIAL — 4 open findings (2 High, 2 Medium); 4 stale findings resolved, 2 re-verified as open.

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe. **[S]** = source-verified; **[R]** = runtime-probed in this audit (`/tmp/opencode/fb023/`); **[A]** = committed/generated artifact. No source was modified.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | V9 gate trusts stub evidence; no recompute verifier [R] |
| F2 | High | Disclosure/parity helpers unreachable (empty parity fixed) [S]/[R] |
| F3 | Medium | Legacy boolean stub path still produces pass:true [R] |
| F4 | Medium | Declared allowlist is the registry itself [S] |

---

## F1 — High: V9 gate trusts a stub evidence object; no recompute hook

**File/symbol:** `src/farmbench/validity/gates.ts#evaluateSecurity:511-522; #ValidityVerifiers:93-101`.

**Live-caller chain / probe:** `validityReleaseReport` → `evaluateValidityGates` → `evaluateSecurity` reads the three fields directly; production-verifiers only fill V1/V3 hooks.

**Evidence ([R] runtime-probed):** Probe: `evaluateValidityGates({v9:{declaredToolsOnly:true,forbiddenCapabilities:[],exposedSecrets:[]}})` → `V9.pass:true` ([R], `probe.json`).

**Impact:** A caller can satisfy V9 with a bare boolean record and no measurement/scans.

**Fix:** Add a V9 verifier that recomputes boundary + secret scan at gate time and make publication require it.

## F2 — High: assertSeedDisclosure and promptParityGate still unreachable in production

**File/symbol:** `src/farmbench/validity/disclosure.ts#assertSeedDisclosure:38, #promptParityGate:89`.

**Live-caller chain / probe:** Caller grep: tests and barrels only; `production-verifiers.ts:58` uses `verifySeasonSeed` directly; publish-gate uses neither.

**Evidence ([S] source-verified):** `promptParityGate([],[])` now correctly returns `pass:false` (empty parity fixed) but no gate calls it ([R]); leak probe via `assertSeedDisclosure` threw as expected ([R]).

**Impact:** Commitment/parity evidence never reaches a publish/no-publish decision.

**Fix:** Wire both helpers into `evaluatePublicationGate`/`runCollection` and fail closed on missing disclosure evidence.

## F3 — Medium: Legacy boolean path in capabilityEnforcementReport can produce a stub pass

**File/symbol:** `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport:230-263 (legacy `declaredToolsOnly` fallback at :252-253)`.

**Live-caller chain / probe:** Measured path is used by evidence.ts; boolean path used by `aggregatePreflightChecks:168-170`, which has no production caller.

**Evidence ([R] runtime-probed):** Probe: `capabilityEnforcementReport({declaredToolsOnly:true})` → `pass:true` with no lists/secrets ([R]).

**Impact:** A future caller omitting lists silently gets a pass, re-opening the stub seam.

**Fix:** Remove the boolean fallback; require `declaredTools`+`exposedTools` and fail closed when absent.

## F4 — Medium: Declared allowlist is the provider-visible registry itself

**File/symbol:** `src/farmbench/validity/evidence.ts:136-137 (`providerVisibleTools()` as declared list)`.

**Live-caller chain / probe:** `collectAutomatedValidityEvidence` feeds registry-derived declared/exposed lists into `capabilityEnforcementReport`.

**Evidence ([S] source-verified):** No independent committed tool allowlist exists (unlike `api-manifest.json`) ([S]).

**Impact:** A tool added to the registry is automatically declared, so boundary measurement cannot detect registry-level scope creep.

**Fix:** Commit a tool allowlist artifact and compare `exportToolSchemas()` against it in release.

---

## Resolved since the earlier audit (now fixed — not open findings)

The following stale claims were re-verified and are **fixed in current source**. They are recorded here so a reader does not re-report them, and so the evidence for the fix is auditable:

- **Stale F1 — 'secret scan never receives real secrets'** — Fixed: `--secret`/`--public-payload` flags feed measured scan in self-check/collect; probe with real secret → `exposedSecrets:['sk-live-123'],pass:false` ([S]/[R]). ([R] runtime-probed)
- **Stale F2 — 'measureToolBoundary not used in publication path'** — Fixed: `capabilityEnforcementReport` calls it with declared/exposed tool lists from `evidence.ts:136-149` ([S]); probe detected undeclared tool ([R]). ([S] source-verified)
- **Stale F3 — 'self-check prints stub capabilities alongside measured release.v9'** — Fixed: `runSelfCheck:286-295` derives `capabilities` from measured `evidence.v9` ([S]/[R], `selfcheck.json`). ([S] source-verified)
- **Stale F4 — 'V9 gate trusts evidence booleans' (full claim)** — Still open as F1 — re-verified with stub probe ([R]). ([R] runtime-probed)
- **Stale F5 — 'declared allowlist is the registry itself'** — Still open as F4 — re-verified ([S]). ([S] source-verified)
- **Stale F3 (scoring lens) — 'empty prompt parity passes'** — `promptParityGate` now requires `compared>0`, returning `pass:false` for empty input ([R]); reachability gap remains F2. ([R] runtime-probed)
