# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that explicit standard flags are
hash-neutral, or is the mechanic cosmetic?

| Gate | Status |
| --- | --- |
| Exposed | n/a (no standard flag) |
| Reachable | n/a |
| Executed | Not re-probed |
| Effective | Invariant enforced structurally |
| Observable | Yes (run manifest/provenance ruleset) |
| Settled | Yes |
| Repeatable | Yes |

## Trace

- Tool/schema: none for standard flags.
- Registration/availability: run manifest/provenance record `rulesetId` (`run-manifest.ts`,
  `run-provenance.ts`).
- Handler: single-mode config resolution (`run-config.ts:210`).
- Engine mutation: config stamped into state.
- Scheduler/Night caller: fixed system set (`tick.ts`).
- Persisted state/invariants: manifest validation only accepts `realism_v1` or legacy
  undefined (`run-manifest.ts:105`).
- Observation/alert: n/a.
- Ledger/NAV: single mode.
- Source symbol: `run-manifest.ts:105`, `tick.ts:127`.
- Evidence class: source-verified; runtime **not re-probed**.

There is nothing to compare across flags, so no 365-day experiment can produce flag-neutrality
evidence. The guarantee is now structural rather than empirical: one config, one system set,
and a throwing divergence check.
