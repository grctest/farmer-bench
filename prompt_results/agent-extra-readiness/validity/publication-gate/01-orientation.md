# 01 — Orientation

## Question

After reading `lat.md/validity.md#Publication gates` and `lat.md/validity.md#Independent verifiers`, does an agent see which V1–V9 gate ids exist and which require an independent verifier?

## What the docs say

- `lat.md/validity.md` ("Publication gates") states that `src/farmbench/validity/gates.ts#GATE_NAMES` and `#ValidityGateId` are authoritative, that V1–V9 and V13 are always evaluated, and that V10–V12 are conditional.
- `lat.md/validity.md` ("Independent verifiers") says gates accept verifiers and that "V1, V3, V9 and V13 fail closed without them".

## What the source actually exposes

- The enumeration lives in [gate-ids.ts](/workspace/farmer-bench/src/farmbench/validity/gate-ids.ts:4): `GATE_IDS` is exactly `V1`–`V13` (13 entries) and `STRICT_RELEASE_GATE_IDS` is all of them ([gate-ids.ts:24](/workspace/farmer-bench/src/farmbench/validity/gate-ids.ts:24)). `gates.ts` re-exports them at [gates.ts:35](/workspace/farmer-bench/src/farmbench/validity/gates.ts:35).
- The agent-visible tool is `get_validity_status` ([registry/observe.ts:385](/workspace/farmer-bench/src/farmbench/tools/registry/observe.ts:385)). It returns `gateIds`, `strictGateIds`, `schemaRollout`, `authority`, `catalogProvenance` and `publicationCommand`.
- `buildObservation` ([observe.ts:5509](/workspace/farmer-bench/src/farmbench/engine/observe.ts:5509)) does not carry any validity/gate field; the agent must call `get_validity_status` explicitly.

### Runtime probe (seed 1)

`bun /tmp/pubgate/probe-surface.ts` created a seed-1 run and invoked `get_validity_status` through the dispatcher:

```json
{
  "gateIds": ["V1","V2","V3","V4","V5","V6","V7","V8","V9","V10","V11","V12","V13"],
  "strictGateIds": ["V1","V2","V3","V4","V5","V6","V7","V8","V9","V10","V11","V12","V13"],
  "validityKeys": ["gateIds","strictGateIds","schemaRollout","authority","catalogProvenance","publicationCommand"],
  "verifierField": []
}
```

So the agent can see **which ids exist**, but **not which gates require an independent verifier**, nor what evidence shape each gate consumes.

## What is broken / missing for an agent

1. `get_validity_status` omits the verifier-requirement mapping. The same repo already has a UI-side map (`GATE_VERIFIERS`, [validity-summary.ts:96](/workspace/farmer-bench/src/_elysia/app/src/validity-summary.ts:96)), but it is not surfaced to the agent tool.
2. The doc's claim that only V1, V3, V9 and V13 fail closed without verifiers is incomplete: `evaluateReference` (V5), `evaluateExploits` (V6), `evaluateDominance` (V7), `evaluateNightly` (V11) and `evaluateDisclosure` (V12) also return `pass: false` when their verifier is absent (`gates.ts:1049`, `:1081`, `:1113`, `:744`, `:770`).
3. There is no agent-visible way to assemble or submit the gate inputs (`V1–V13` evidence). `get_validity_status` returns only a `publicationCommand` string; the actual inputs remain CLI/operator work.

## Fixes

- Extend `get_validity_status.data` with `verifierRequirements: Readonly<Record<ValidityGateId, string>>` and `requiredEvidence` (reuse `GATE_VERIFIERS` from the dashboard summary, or move that map into `validity/gate-ids.ts` so both surfaces share one source of truth).
- Correct `lat.md/validity.md` "Independent verifiers" to list every verifier-backed gate (V1, V3, V5, V6, V7, V9, V11, V12, V13).

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1 `get_validity_status`)
- Outcome: gate ids visible; verifier requirements not visible

