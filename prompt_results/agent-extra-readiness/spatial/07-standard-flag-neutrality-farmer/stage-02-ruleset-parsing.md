# Stage 2: Ruleset parsing

Drive `parseRulesetId`: are unknown rulesets rejected and `standard` resolved exactly as
documented?

| Gate | Status |
| --- | --- |
| Exposed | No such symbol |
| Reachable | n/a |
| Executed | n/a |
| Effective | n/a |
| Observable | n/a |
| Settled | n/a |
| Repeatable | n/a |

## Trace

- Tool/schema: none. `rg parseRulesetId src/farmbench` returns no matches.
- Registration/availability: the only ruleset is the literal `'realism_v1'`
  (`run-config.ts:241`, `run-manifest.ts:65`, `run-provenance.ts:67`).
- Handler: there is no parser; ruleset ids are validated as strings/literals in
  persistence/manifest code.
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: manifests accept `realism_v1` (or undefined for legacy)
  (`run-manifest.ts:105`).
- Observation/alert: n/a.
- Ledger/NAV: n/a.
- Source symbol: `run-config.ts:241`.
- Evidence class: source-verified.

`standard` is not a ruleset in the current code. Recorded as SN-01 (stale reference).
