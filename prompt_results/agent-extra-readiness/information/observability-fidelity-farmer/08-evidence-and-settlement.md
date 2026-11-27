# Stage 8 — Evidence and settlement

This stage asks what a fixed-seed 365-day year actually proves about fidelity being view-only, and what the surrounding evidence machinery records.

## What the year proves

From probe §7, the same seed-1 dispatcher-driven year at four levels produced one terminal hash, one NAV, one profit and one sale count **when fidelity is attached only to the session**. Combined with probe §8 (state/observation JSON unchanged by `applyObservability`) and probe §6 (mutation results unchanged), this is positive evidence for the narrow claim: **the transform itself is pure and settlement is fidelity-neutral**.

It does not prove the broader claim on the public driver path, because probe §3 showed four different terminal hashes for the same no-op year when the level is stamped through `runDispatcherNoopYears`/`applyRunProvenanceToState`.

## Evidence plumbing that does *not* close the gap

- `src/farmbench/validity/exploits.ts#runAdvancedSystemsExploitChecks:606-788` includes an `observability-state-neutrality` probe whose helper (`observabilityNeutralityCheck:731-742`) returns pass when "observability remains a pure observation transform". Its input (`AdvancedSystemsExploitInput.observability:637`) is caller-supplied; it does not inspect the `runConfig` seam that F1 changes. It therefore cannot detect the hash divergence.
- `src/farmbench/validity/gates.ts#evaluateFairness:268` compares `model.observability` across models in V1 fairness evidence. `src/farmbench/season/attempt.ts#buildAttemptProvenance:277-280,302,314` records a `missing` run as `modelSettings.observability:'full'` and omits the top-level field, so any downstream disclosure derived from that provenance cannot distinguish it from a full-fidelity run.
- `lat.md/validity#Independent verifiers` concerns seed/archive recomputation, not fidelity; no gate compares terminal hashes across fidelity levels for a shared seed.
- `src/farmbench/runner/observability.ts#observabilityReportKey:258-260` is a helper for grouping results by level, but it has no production caller (only `tests/unit/runner/agent-surface.test.ts:209`). `perturbedToolList:136-141` (tests only) and `perturbedParameterOrder:192-199` (no callers at all) are the same class of dead helper (F7).

## Orientation for the agent

Probe §9: 403 tools, of which only `get_observation` is fidelity-related; the prompt does disclose the active level through the `observability` metadata object, and `lat.md/providers.md#Prompt module` documents the read-batching and tool cheat-sheet conventions. The agent can see the level but has no tool that returns canonical, unprojected values (F6). `src/farmbench/tools/input-schema-fallbacks.ts` is live through `registry.ts:238-243,297-298,338-342`, so enabling tools are schema-visible; this is not the gap.

## What to add for real evidence

1. A metamorphic relation (alongside `METAMORPHIC_RELATIONS` in `lat.md/validity#Exploits, metamorphic, and counterfactual`) asserting `stateHash`/`finalHash` equality across all four levels for seed 1 after identical tool calls.
2. Wire `runAdvancedSystemsExploitChecks` to compare actual state hashes from two runs rather than a caller-supplied boolean.
3. Seal the actual fidelity level in attempt provenance (including `missing`) so V1 fairness can tell levels apart.
4. Delete or wire the three dead helpers listed above.

Until then, the honest statement is: *fidelity is view-only inside `applyObservability` and settlement, but the shipped CLI/dispatcher provenance path writes the level into canonical state and the evidence layer cannot detect it.*
