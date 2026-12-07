# Stage: path parity (direct vs dispatcher)

Whether the engine-facade/direct path and the dispatcher path report the same
winning code.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Dispatcher entry | full envelope | session | `invokeTool` → `invokeToolCore` | committed after checks | yes | envelopes, idempotency | transcript | n/a | `src/farmbench/runner/dispatcher.ts:961,997` | source-verified |
| Direct entry | no envelope | session | `invokeDirectTool` → `invokeToolCore` | committed after checks | yes | none (omits envelopes) | projected data | n/a | `src/farmbench/runner/scripted.ts:1362-1377` | source-verified |

## Trace

- Both paths call the same `invokeToolCore` with the same argument set
  (`dispatcher.ts:961` and `scripted.ts:1370`); the direct path passes
  `callId: undefined` and `countRound: true`.
- Guard order is therefore identical by construction. The dispatcher-only
  additions are envelopes, idempotency keys, transcripts and persistence
  (`invoke-guards.ts:7-9`), not guard predicates.
- `lat.md/runner-internals.md:5,29` states both entry points run through
  `invokeToolCore`; source confirms.

## Conclusion

Fully functional. Same winning code on both paths for the same session state;
divergence would require a state difference, not a path difference.
