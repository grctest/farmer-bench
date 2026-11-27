# V9 tool-boundary security farmer — readiness audit index

Scope: **the V9 evidence record is genuinely produced by tool-boundary and seed-disclosure checks that can fail a release.** Persona: an agent running `--self-check` and `--collect`, inspecting V9, then supplying a stub `declaredToolsOnly:true` with a real secret in a public payload. Verdict: **PARTIAL — the V9 gate in the automated evidence path measures the tool boundary, but secret scanning is never fed real secrets and the disclosure/parity helpers have no release caller.**

Evidence legend: **[S]** source-verified; **[R]** runtime-probed (`/tmp/opencode/fb023/{probe.out,selfcheck.json,collect.json}`). No source edited, no live model provider used.

## Probe results (runtime-probed)

| Probe | Call | Observed |
|---|---|---|
| Stub report | `capabilityEnforcementReport({declaredToolsOnly:true})` | `{declaredToolsOnly:true, forbiddenCapabilities:[], exposedSecrets:[], pass:true}` |
| Measured boundary | `capabilityEnforcementReport({declaredTools:['a'],exposedTools:['a','evil']})` | `declaredToolsOnly:false`, `pass:false` |
| Secret scan | `secretExposureScan([{note:'sk-live-123'}], ['sk-live-123'])` | `['sk-live-123']` |
| Secret in report | `capabilityEnforcementReport({declaredToolsOnly:true, publicPayloads:[...], secrets:['sk-live-123']})` | `exposedSecrets:['sk-live-123']`, `pass:false` |
| Gate trusts boolean | `evaluateValidityGates({v9:{declaredToolsOnly:true,forbiddenCapabilities:[],exposedSecrets:[]}})` | `V9.pass:true` |
| Automated evidence | `collectAutomatedValidityEvidence().v9` | `declaredToolsOnly:true`, `exposedSecrets:[]` — no secrets supplied by any production caller |
| Self-check output | `--self-check` `capabilities` field | stub-shaped: `declaredToolsOnly:true`, empty arrays (the `release.v9` path is measured) |
| Disclosure helpers | `promptParityGate([],[])` | `compared:0`, `pass:true`; `assertSeedDisclosure` callers: tests only |

## Stage documents

1. [Orientation](01-orientation.md) — what V9 must prove.
2. [Declared surface](02-declared-surface.md) — `providerVisibleTools()` / `exportToolSchemas()`.
3. [Boundary measurement](03-boundary-measurement.md) — `measureToolBoundary`.
4. [Secret scan](04-secret-scan.md) — `secretExposureScan` with real values.
5. [V9 record](05-v9-record.md) — `capabilityEnforcementReport` sources.
6. [Seed disclosure](06-seed-disclosure.md) — `assertSeedDisclosure` / `promptParityGate` reachability.
7. [Gate evaluation](07-gate-evaluation.md) — `ValidityGateId` V9 fail-closed behavior.
8. [Evidence and settlement](08-evidence-and-settlement.md) — concrete block vs cosmetic record.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **High [S/R]** — no production caller supplies `secrets`/`publicPayloads` to `collectAutomatedValidityEvidence`, so `secretExposureScan` always scans an empty list and V9 can never fail on a real exposed secret.
2. **High [S]** — `assertSeedDisclosure` and `promptParityGate` have zero production callers (tests only); empty-parity probe passes.
3. **Medium [S/R]** — `evaluateSecurity` trusts the three supplied booleans/arrays; the self-check's printed `capabilities` object is a stub even though `release.v9` is measured.

## Documentation grounding

Read all non-test `lat.md/*.md` plus root `README.md`. Anchors: `lat.md/validity.md#Independent verifiers:43-47`, `lat.md/design-decisions#Gameability resistance:59-65`, `lat.md/public-api.md#Tool envelopes:17-23`, `lat.md/validity-evidence#Capabilities and disclosure:21-25`, `#Automated evidence assembly:51-55`.
