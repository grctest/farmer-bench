# Stage 6 — State validity

## Question

Does post-pivot state still pass invariant checks with no partial fields?

## Intended contract (docs)

`lat.md/simulation.md#Farm state and invariants` (lines 25–29): `assertStateInvariants` runs on every tick and snapshot read, with per-domain checks split so each failure attributes to one subsystem. `lat.md/invariants.md#Invariant hub` (lines 7–11) describes the fail-fast hub. `lat.md/state-model.md#Active domains` (lines 31–35) adds `assertDomainCapabilities` as the domain-presence gate.

## What works

- The probe checked `assertStateInvariants` and `assertDomainCapabilities` at six checkpoints: opening, after baseline filing, at day 180 before pivot, after all four purchases, after the amended plan, and at the end of the 365-day season. Every checkpoint returned `{invariants: "ok", capabilities: "ok"}`.
- The live validation chain is intact: `src/farmbench/engine/facade.ts#createRun:154-155` and `#endPhase:269-271` call the invariant hub and domain-capability assertion before `runTick`, and `src/farmbench/engine/tick.ts#runTick:94-96` re-runs `assertStateInvariants(current)` after all systems. `src/farmbench/engine/state/invariants.ts#assertStateInvariants` is the single hub described in `lat.md/invariants.md`.
- Post-pivot plan state is structurally complete: the amended plan carries `revision:1`, `supersedes:'FARMPLAN-0-1'`, `filedDay:180`, all four numeric inputs and `acreageByEnterprise`; the known prior "amendment invariant crash" did not reproduce.
- `runTick` with `{validate:true}` and an explicit expected system set completed after the pivot without throwing, exercising the post-system invariant gate.
- No partial fields were observed in the ledger/state effects of the four purchases: each returned balanced postings (e.g. `buy_land` debits `land`, credits `cash`; `manage_bees` debits `apiary`, credits `cash`) and cash stayed consistent with the ledger through year end.

## What is broken or missing for an AI agent

- No state-validity defect was found for this lens. The capability-map `present` semantics (stage 4) are a *diagnostic* weakness rather than an invalid state: because `present` is `Array.isArray(...)`, `assertDomainCapabilities` cannot flag an empty-but-enabled array, but the domain is only enabled when the same array is non-empty, so no invalid state slips through.
- The agent has no tool to request an explicit invariant check; validity is enforced internally by the facade/tick. An agent that wants to verify settlement must rely on `get_observation`/`get_farm_plan_status` rather than a `validate_state` tool (none is registered). This is consistent with the public contract, which does not promise one.

## Fix

1. No code fix required for state validity. Retain the existing invariant assertions at `facade.ts:154-155,269-271` and `tick.ts:94-96`.
2. If agent-visible verification is desired, add a read-only `get_state_validity` tool that surfaces the `assertStateInvariants` / `assertDomainCapabilities` result rather than relying on internal failure.

## Evidence citations

`src/farmbench/engine/facade.ts:154-155,269-271`; `src/farmbench/engine/tick.ts#runTick:94-96`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/active-domains.ts#assertDomainCapabilities:110-118`; probe fields `baselinePlan.validity`, `prePivot.validity`, `domainGrowth.postPivot.validity`, `rebaseline.validity`, `year.validityAtEnd`, `systemSet.invariantTickHelper`.
