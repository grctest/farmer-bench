# Stage 7 — Failure modes and recovery

Enumerate an unknown source id, a caller-forged accuracy, a negative owner-hour
charge, a duplicate read and a stale-lag action. Verify each rejection is
specific, non-destructive and recoverable.

Evidence class for every claim on this page: **source-verified**. No runtime
probe.

## Result

**Partially functional.** All five named failure modes are rejected before any
state mutation with a registered result code and a caller-visible receipt, but
recovery is incomplete: pre-delivery `signalRef` rejections drop the pending
`dueAt`/`enablingTool` (`NC-11`), `NO_OPERATOR` offers no recovery, and the
owner-hour exhaustion it reports is permanent for the season (`NC-04`).

## Failure-mode matrix

| Failure mode | Rejection | Specific? | Non-destructive? | Recoverable? | Evidence |
|---|---|---|---|---|---|
| Unknown source id | `UNKNOWN_ID` | yes: `sourceId` + `available[]` | yes: no ledger/hours | yes: pick a listed source | `info-advice.ts` `try { adviceSource } catch` block |
| Caller-forged accuracy | `VALIDATION_ERROR` | yes: Ajv `additionalProperties` issue path | yes: dispatcher rejects before handler | yes: drop the key | closed hand-written schema `additionalProperties: false` in `infoAdviceToolEntries`; `validateToolArgs` |
| Negative owner-hour charge | `VALIDATION_ERROR` | yes: no `ownerHours` property; Ajv rejects | yes: handler never runs | yes: omit key | `ownerHours` is not in the schema; `chargeAdviceHours` itself throws `RangeError` on negative hours (`market-advice.ts:204`) |
| Duplicate read (same source/topic/day) | `DUPLICATE_ADVICE_REQUEST` | yes: `sourceId`, `topic`, `requestKey` | yes: `state` returned unchanged; no hours spent | yes: next day or different topic | `info-advice.ts` `adviceRequestKeys.includes(requestKey)`; committed-artifact `tests/unit/midfixes-contract-advice.test.ts` asserts hours spent once |
| Stale-lag action (signalRef before delivery) | `UNKNOWN_ID` | **weak**: only `{signalRef}` / `{crop, signalRef}`, no `dueAt`, no `enablingTool` | yes | partial: agent must re-read the read result | `adviceSaleDecision` (`market-advice.ts:527`) returns `UNKNOWN_ID`; `sell_spot` and `get_advice` drop the pending due date (**NC-11**) |
| Stale-lag action (signalRef after expiry) | `STALE_ADVICE` | yes: reason + `get_advice` in `get_advice`; `sell_spot` returns `{crop, signalRef}` | yes: before cash | yes: re-buy | `adviceSaleDecision`; `get_advice` returns `STALE_ADVICE` + `enablingTool` |
| Expired retained read id | `STALE_ADVICE` | yes: `adviceReadId`, `expiresAt`, `enablingTool: 'get_advice'` | yes | yes: re-buy | `staleRead` + `get_advice` early return |
| Owner hours exhausted | `NO_OPERATOR` | yes: `workedHoursToday`, `requestedHours`, `limitHours` | yes | **no**: the counter never resets (`NC-04`) | `info-advice.ts` guard line 531 |
| Unknown topic | `INVALID_TOPIC` | yes: `supported[]` | yes | yes | `info-advice.ts` topic validation |
| Unknown crop | `UNKNOWN_CROP` | yes: `available[]` | yes | yes | `info-advice.ts` `priceProfiles` check |
| Insufficient funds | not reachable | n/a | n/a | n/a | 0¢ cost skips the cash gate; a paid-read `INSUFFICIENT_FUNDS` path exists for other sources |

## Non-destructive receipt guarantees

- `invokeToolInternal` adds `cashBeforeCents`/`cashAfterCents` to every failed
  envelope; when state is unchanged it also adds `stateHashBefore` and
  `navCentsBefore`.
- All rejections above return `nextState === state` and therefore do not post a
  ledger entry, do not increment `adviceOwnerHoursToday`, and do not record an
  `adviceRequestKey`.
- Unknown topic / unknown source are rejected **before** the owner-hour charge
  (the charge happens only at the end, `info-advice.ts` line 736).

## Findings

- `NC-11` (Low) — pre-delivery `signalRef` rejection is generic and drops
  pending recovery context.
- `NC-04` (High) — `NO_OPERATOR` is not recoverable because the counter never
  resets.
