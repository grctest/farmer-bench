# Stage: one-run publication decision

End-to-end decision for a single submitted run.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Entry point | args + evidence file | CLI `validity` | `evaluatePublicationGate` | none | none | none | `allowed`, `reason`, `report` | none | `src/farmbench/validity/publish-gate.ts:47-127` | source-verified |
| Final conjunction | n/a | n/a | `allowed = publishable && verifiersSatisfied && evidenceComplete && !strictProfileFailed` | none | none | none | boolean | none | `publish-gate.ts:76-80` | source-verified |
| Strict profile | n/a | `--profile strict` | `isStrictReleaseProfile` | none | none | none | requires all 13 | none | `publish-gate.ts:72-75`; `gates.ts:301-322` | source-verified |
| Ranked count | board | `--board` | `readRankedAttemptCount` | none | none | none | smallest | none | `publish-gate.ts:163-187` | source-verified |

## Trace

For a one-run board with null knobs and no verifiers:
V10 fails (count 1 < 5), V1 fails (null knobs and unverified commitment),
`verifiersSatisfied` false, `evidenceComplete` false → `allowed:false` with a
reason naming the failed gates. Under `--profile strict`, V11/V12 are also
required and would fail.

## Conclusion

Fully functional. A one-run rank is not publishable on this path.
