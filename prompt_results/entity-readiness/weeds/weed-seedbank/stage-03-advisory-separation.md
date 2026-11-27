# Stage 3 — Advisory separation — `weed-seedbank`

`projectWeedSeedbank` is a multi-season advisory wrapper that reuses the nightly helper per escape/control event and returns an end-of-season trajectory. It has no production caller anywhere in `src/farmbench`; no cross-season seedbank projection reaches settlement.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `projectWeedSeedbank` defined as multi-season projection | source-verified | PASS | src/farmbench/engine/soil.ts#projectWeedSeedbank:1155-1203 |
| Zero production callers (definition only in src) | source-verified | FINDING (High) | grep over src/farmbench/**/*.ts: only soil.ts:1155 |
| Projected numbers never posted to ledger/NAV | source-verified | FINDING (High) | no `projectWeedSeedbank` in scoring.ts or any work-order handler |
| Live settlement uses the nightly helper instead | source-verified | PASS | src/farmbench/engine/agronomy.ts:871-884 |

## Full trace

- **Public tool/action + exact schema.** No tool exposes the projection; the helper is not re-exported through `public/engine.ts` either (grep found no barrel entry).
- **Registration and availability predicate.** Not applicable — no registry entry, so the advertised capability cannot be invoked by a provider agent.
- **Handler.** None.
- **Engine mutation.** None; the helper is pure and returns `readonly number[]`.
- **Scheduler/Night caller.** None in production; the nightly path calls `advanceWeedSeedbank` directly.
- **Persisted state and invariants.** Projection output is never written to `field.weedSeedbank`; invariants are unaffected.
- **Observation/alert.** No observation surfaces the projection.
- **Ledger/NAV settlement.** No posting and no NAV bucket consumes it.
- **Exact source symbols.** soil.ts#projectWeedSeedbank:1155-1203; soil.ts#advanceWeedSeedbank:1131; agronomy.ts:871-884; scoring.ts#scoreFarmRun:930.
- **Evidence class.** source-verified; runtime not re-probed.

## Gate notes

Exposed FAIL. Reachable FAIL. Executed FAIL. Effective FAIL. Observable FAIL. Settled/durable FAIL. Repeatable n/a. This is the documented gap, not credit for settlement.

## Stage verdict

**Not functional as an agent-facing capability** — advisory-only with no production caller; the overall entity verdict remains Partially functional because the live helper path is wired.
