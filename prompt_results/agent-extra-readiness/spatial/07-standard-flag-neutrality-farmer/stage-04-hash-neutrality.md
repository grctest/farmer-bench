# Stage 4: Hash neutrality

Compare stateHash with and without explicit standard flags: does a flag alone change the
hash?

| Gate | Status |
| --- | --- |
| Exposed | n/a (no standard flag) |
| Reachable | n/a |
| Executed | Not re-probed |
| Effective | Structurally yes |
| Observable | Yes via state hash |
| Settled | Yes |
| Repeatable | Yes |

## Trace

- Tool/schema: no flag exists.
- Registration/availability: `RunConfigSelection` has no ruleset/standard switch
  (`lat.md/architecture.md:29`).
- Handler: `resolveRunConfig` produces the same config for the same selection; for a given
  seed only `weatherSeed` varies (`lat.md/architecture.md:23`).
- Engine mutation: `applyRunConfigToState`.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: state hash is canonical over the state
  (`core/canonical.ts#canonicalHash`).
- Observation/alert: n/a.
- Ledger/NAV: n/a.
- Source symbol: `run-config.ts:210`.
- Evidence class: source-verified; runtime not re-probed.

The question "does a flag alone change the hash" has no test subject: there is no standard
flag. Passing `{}` versus no `spatial` yields the same resolved config, so it cannot change
the state.
