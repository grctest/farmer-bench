# Stage: claim readiness

`cropClaimReadiness` must fail closed without both filed acreage and a
substantiating event. Docs: `lat.md/information-programs.md#Insurance`,
`lat.md/events-markets.md#Events`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | crop claim settlement path |
| Reachable | pass | insurance tool entries |
| Executed | pass | `cropClaimReadiness(policy, yearIndex, day, documentsFiled?)` (`src/farmbench/engine/insurance-engine.ts:864`) |
| Effective | pass | requires claim year, loss day, reported day, timely notice, documents and adjuster hold (`:870-893`) |
| Observable/recoverable | pass | typed block reasons (`:850-861`) |
| Settled/durable | pass | policy fields are persisted state |
| Repeatable/economical | pass | coverage must cover the loss day (`cropPolicyCoversDay`) |

## Per-stage trace

- `no_claim` when the policy lacks a claim for this year (`insurance-engine.ts:870-881`).
- `late_notice` when the 72-hour notice was missed (`:882-883`).
- `missing_documents` unless persisted completeness or an engine-derived
  `documentsFiled` is true (`:884-886`).
- `adjuster_hold` until the hold day (`:887-892`).
- `ready` only when all pass (`:893`).

## Evidence class

source-verified. Runtime "not re-probed".

## Notes

`documentsFiled` is an optional parameter; settlement callers must supply a
state-derived value, not a caller string. The tool path derives it from
`claimDocumentsFiledForCrop` (see `stage-appeal-integrity.md`).
