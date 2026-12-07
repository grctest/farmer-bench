# Stage 3: Invariant coverage

`assertStateInvariants` must validate newly active domains instead of skipping
them.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | `assertStateInvariants` exported (engine/state/invariants.ts:117) |
| Reachable | Pass | Called by tick, facade, dispatcher, persistence (grep: tick.ts:117, facade.ts:218/278/337, dispatcher.ts:1520, snapshot-storage.ts:344, run-manifest.ts:84) |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Per-domain asserts listed in the hub |
| Observable | Pass | Failures throw `TypeError` with domain-specific text |
| Settled | Pass | Runs every tick / snapshot |
| Repeatable | Pass | Deterministic |

## Trace

- Tool/schema: none; internal gate.
- Registration/availability: hub at engine/state/invariants.ts:117-203.
- Handler: hub calls `assertLivestock` (150), `assertApiaryContracts` (153),
  `assertStorageAssignments` (158), `assertManureStorageState` and mass
  conservation (187-188), `assertAdvancedSystemsState` (199, covering
  aquaculture ponds at invariants-extra.ts:205-229), plus machinery seams
  (123, 159).
- Engine mutation: none.
- Scheduler/Night caller: tick.ts:117 each phase boundary.
- Persisted state/invariants: the hub itself.
- Observation/alert: thrown error reaches the tool envelope.
- Ledger/NAV: `assertLedger` (160) checks balance and cash parity.
- Source symbol: `assertStateInvariants` in
  `src/farmbench/engine/state/invariants.ts`.
- Evidence class: source-verified.

## Notes

No real activatable domain was found without a validator path in the hub.
`bees` has no separate validator because it is backed by the `apiary`
collection, which `assertApiaryContracts` and the foundation apiary seams
validate.
