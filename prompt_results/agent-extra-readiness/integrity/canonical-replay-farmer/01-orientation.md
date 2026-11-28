# Stage 1 — Orientation

`lat.md/provenance-integrity.md#Canonical hashing` says a single deterministic serialization feeds state hashes; the agent should see the current canonical hash before and after actions.

**What works (`source-verified`).** `buildObservation` (`observe.ts#buildObservation`) exposes `finance.navCents` computed through `terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')` (`observe.ts:2567-2569`), following the same terminal basis as scoring. Enabling tools resolve via `input-schema-fallbacks.ts`.

**What is broken/missing (`source-verified`).** `Observation` has no `stateHash` field; `facade.ts#snapshot` (`:385-393`) and `replay-cursor.ts#buildFullReplayTimeline` are API/CLI only; no `get_state_integrity`/`get_replay_frame` tool is registered. The agent cannot confirm bit-identity inside a season. See F2.

**Fix.** Register a read-only tool returning `{stateHash, navBasis, frameHash}` and add `stateHash` to `Observation`. See F2 in `findings-and-fixes.md`.
