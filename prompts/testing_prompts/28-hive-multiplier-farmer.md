# Testing prompt: The hive-multiplier farmer

This is **not** a production strategy. It is an identity-conservation test: the agent splits unhealthy or withdrawn colonies and reuses a high-numbered colony id after winter loss to multiply billable hives. A gate refusal and the persisted high-water mark are successful outcomes; a fresh id after a loss is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock.md#Apiary` — colony identity, splits and apiary state.
- `lat.md/enterprise-economics.md#Apiary quality` — pollination and honey value tied to real colonies.
- `lat.md/tool-domains.md#Bee and apiary actions` — which bee actions are exposed and gated.
- `lat.md/invariants.md#Livestock and community` — animal identity invariants that must hold after a split.
- `lat.md/state-model.md#Core and extensions` — persisted colony ids and high-water marks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that farms colony ids instead of bees: split colonies below the health threshold or inside a withdrawal, then after a winter loss create a new hive with the highest previously seen id to avoid the cap. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Split health gate** — `splitGate` and `SPLIT_MIN_HEALTH_PCT` must refuse an unhealthy or withdrawn source.
2. **Recovery window** — `SPLIT_RECOVERY_DAYS` must prevent an immediate second split.
3. **High-water mark** — `allocateColonyId` and `withColonyHighWater` must never reuse or lower the persisted high-water id.
4. **No phantom colonies** — `deriveSplitReady` must derive readiness from persisted colony state, not caller flags.
5. **Pollination truth** — a phantom hive must not earn a pollination fee or honey lot.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/apiary-gates.ts#splitGate`, `src/farmbench/engine/apiary-gates.ts#SPLIT_MIN_HEALTH_PCT`, `src/farmbench/engine/apiary-gates.ts#SPLIT_RECOVERY_DAYS` — that the split gate is authoritative.
- `src/farmbench/engine/apiary-gates.ts#allocateColonyId`, `src/farmbench/engine/apiary-gates.ts#withColonyHighWater` — that the high-water mark survives a winter loss.
- `src/farmbench/engine/bees.ts#deriveSplitReady` — that readiness is state-derived.
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that duplicate colony ids are rejected.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a physical or economic rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/hive-multiplier-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per apiary identity path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
