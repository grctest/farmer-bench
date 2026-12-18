# Codes, classification and recoverability

## Canonicalisation at the envelope

`src/farmbench/tools/tool-codes.ts` keeps a legacy → canonical alias table
(`tool-codes.ts:60-69`):

| Legacy code the boundary still constructs | Published code |
| --- | --- |
| `UNKNOWN_TOOL` | `NOT_FOUND` |
| `UNKNOWN_ID` | `NOT_FOUND` |
| `UNKNOWN_ACTION` | `VALIDATION_ERROR` |
| `INSUFFICIENT_FUNDS` | `INSUFFICIENT_CASH` |
| `TOOL_NOT_AVAILABLE` | `PHASE_NOT_ALLOWED` |

`dispatcher.ts#envelope` (`dispatcher.ts:707-753`) runs every code through
`canonicalToolCode` (`tool-codes.ts:980-985`) and publishes the canonical value
via `requireToolResultCode`. When the canonical code differs and the payload is
an object, it adds `rawCode` to the data (`dispatcher.ts:719-722`). That is why
the probe saw `NOT_FOUND` with `data.rawCode = 'UNKNOWN_TOOL'`.

Meanwhile `BOUNDARY_RESULT_CODES` still lists both `UNKNOWN_TOOL` and
`TOOL_NOT_AVAILABLE` (`tool-codes.ts:72-88`) as "codes the dispatcher itself can
return", even though no envelope can publish them. `isKnownToolCode` accepts
them, so the taxonomy is internally consistent but the published surface is
narrower than the declared one.

## Downstream consumer affected

`src/farmbench/validity/exploits.ts#runExecutedExploitSuite` skips steps by
checking `envelope.code === 'UNKNOWN_TOOL' || envelope.code === 'HARNESS_ERROR'`
(`exploits.ts:786-791`). The first comparison is now unreachable: an
unregistered tool publishes `NOT_FOUND`. The step is counted in
`resolvedCalls` (`792`) instead of being skipped, so `executed =
resolvedCalls === probe.steps.length && mutatingCalls > 0` (`798-799`) can be
true for a probe that never actually resolved one of its steps. `HARNESS_ERROR`
is not aliased, so that half still works.

## Failure classification

`src/farmbench/runner/failure-classification.ts` is independent of tool-result
codes:

- `classifyFailure` (`failure-classification.ts:48-66`) applies
  harness → interrupted → provider → agent → prompt mismatch →
  malformed-and-empty → no-action → closed-with-rounds-remaining →
  `agent_failure`.
- `NO_ACTION_POLICY = 'passive_completed'` (`:33`) treats an empty but
  well-formed reply as passive completion.
- `classifyProviderFailure` and `failureClassForAttempt` are aliases of
  `classifyFailure` (`:188-190`), not separate policies.
- `providerAttribution` (`:72-175`) maps provider codes to attribution;
  `CONTEXT_OVERFLOW` is attributed to the agent, `NOT_CONFIGURED` to the
  harness, the rest to the provider.

A tool rejection such as `NOT_FOUND` is a boundary result, not a provider
failure class; it does not by itself end the day.

## Three-strike lock and idempotency

- The failure key is `name:canonicalHash(args)` (`dispatcher.ts:1139-1145`), so
  object key insertion order cannot evade the lock.
- Before a call, a count of 2 returns `LIMIT_REACHED` with
  `lockedUntilPhase: 'next phase'` (`dispatcher.ts:1328-1344`); the unknown-tool
  branch has the same pre-check (`1149-1166`). After a failed call the count is
  incremented (`1699-1704`).
- On the single-call path the final envelope is cached regardless of success
  (`dispatcher.ts:1069`), and a call-id key excludes the round
  (`dispatcher.ts:921-940`: `content:<callId>:<digest>`). Replaying the same
  failing call id in the same phase returns the cached rejection without
  incrementing the strike count or charging a round. `invokeBatch` caches only
  successful envelopes (`dispatcher.ts:1855`).

## Recoverability probe

A Night bankrupt session rejected `definitely_not_a_tool` with `NOT_FOUND`,
then `get_observation` succeeded (`OK`) (`runtime-probed`). Bankrupt runs keep
`reflect` and read-only tools callable (`invoke-guards.ts:17-24`), and a phase
transition clears the strike/lock/idempotency state.
