# 01 · Orientation: what V9 must prove, and who can see it

## The docs that define the claim

- `lat.md/validity.md#Independent verifiers` (lines 65-69): "Gates accept
  verifiers so published evidence is recomputed, not trusted; V1, V3, V9 and V13
  fail closed without them." Concretely: "V9 recomputes the tool boundary and
  secret scan and V13 recomputes exploit/metamorphic coverage, all failing closed
  when a hook is missing."
- `lat.md/design-decisions.md#Gameability resistance` (lines 67-73): evidence
  must be executable, not asserted. A stub evidence record must not pass.
- `lat.md/public-api.md#Tool envelopes` (lines 19-25): the provider-facing tool
  surface is a discriminated-union envelope over the dispatcher, pinned by
  `api-manifest.json`; this is the boundary V9 is supposed to measure.
- `lat.md/validity-evidence.md#Capabilities and disclosure` (lines 25-29):
  `capabilityEnforcementReport` "is the V9 evidence record: it requires both
  declared and exposed tool lists, measures the boundary from them, and fails
  closed without them (no boolean fallback)"; `secretExposureScan` scans "real
  credential values (scanning variable names is not evidence of leakage)."

So the documented promise is: V9 = a measured tool boundary **plus** a scan for
real credential values, independently recomputed by a production verifier, and
a missing verifier fails the gate.

## What actually exists

- `ValidityGateId` includes `V9` (`src/farmbench/validity/gates.ts:25-38`), the
  gate is in `MANDATORY_GATE_IDS` (`gates.ts:325-336`) and in the strict profile
  (`gates.ts:340-354`), and `evaluateSecurity` (`gates.ts:1072-1095`) fails closed
  when the evidence section or verifier is absent.
- The production verifier is wired: `createProductionVerifiers` returns
  `verifySecurity: () => security` (`src/farmbench/validity/production-verifiers.ts:148`),
  where `security` is a `capabilityEnforcementReport` built from
  `providerVisibleTools()` and `exportToolSchemas()` (`production-verifiers.ts:112-119`).
- But both measurements are structurally vacuous; see 03 and 04. In short:
  `exportToolSchemas()` is a projection of `providerVisibleTools()`
  (`src/farmbench/tools/registry.ts:1157-1171`), and the secret list defaults to
  empty (`src/farmbench/validity/capabilities.ts:348-351`).

## The persona: an AI agent playing a 365-day season

The prompt asks the auditor to adopt the agent's perspective and play a full
season through the public tool surface. That persona exposes a framing fact:

- There is **no tool** that exposes validity gates, V9, the tool boundary or the
  secret scan. Searching the whole tool tree for `validity|v9|capability`
  returns only unrelated domain words (e.g. machine capabilities). The farmer
  agent interacts with `TOOL_REGISTRY` through `invokeTool`; the validity
  toolkit is a `scripts/`/CLI surface.
- Therefore the season agent cannot run `scripts/validity-gates.ts`, cannot see
  its V9 verdict, and cannot be blocked by it mid-season. V9 is an
  operator/release property, evaluated outside the 365-day loop.
- The only UI surface that touches V9 is the run-detail security summary, and it
  explicitly reports `gateState: 'not-evaluated'` with the reason "The release
  report that evaluates V9 is not stored with this run, so no gate verdict
  exists here." (`src/_elysia/app/src/routes/runs.ts:188-194`;
  `src/_elysia/app/src/validity-summary.ts:409-425`).

## What this means

For the farmer persona, V9 is invisible and non-actionable. For the operator,
V9 is supposed to be the release gate that proves the farm agent could not have
reached shell/file/network capabilities or leaked credentials. The rest of this
audit asks whether that operator-side gate is live. It is not (see H-1…H-4).

## Fixes

- If V9 is meant to constrain the season agent, expose it: a read-only
  `get_validity_status` tool would let the agent see the boundary and secret
  scan verdicts, and a session-level refusal would make a forbidden capability
  actionable. If it is not meant to constrain the agent, the docs should say
  V9 is a release-only property and stop describing it as a tool-surface
  measurement of the season.
- Store the release report (or its V9 subset) beside the run so the dashboard's
  `verdictRow` (`validity-summary.ts:409-425`) can show a real verdict instead of
  `not-evaluated`.
