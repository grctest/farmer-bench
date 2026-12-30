# Dedupe and re-filing

## Scope

A second filing for the same event, field and year must return a dedupe result and pay nothing. Re-filing must not reset the 30-day notice clock or mint a second payment.

## Design intent

- `lat.md/information-programs.md#Programs` — `evaluateDisasterAid` validates the notice window, known-document set and acre cap; one claim per event.
- `lat.md/provenance-integrity.md#Canonical hashing` — state identity is hash-derived, so a repeated claim must leave state byte-identical.

## Source path

- `src/farmbench/tools/registry/disaster-aid.ts#disasterAidDedupeKey` (line 76) builds `disaster_aid:<eventId>:<yearIndex>` and the claim tool stores it in `programsState.applications`; the pre-payment check returns `ALREADY_FILED`.
- `src/farmbench/engine/disaster-aid.ts#recordAidFiling` (line 116) keeps the earliest `filedDay` and refuses a re-filing that would reduce `filedDay - lossDay`.
- The shared recovery ceiling `disasterRecoveryCapCents(acres) = acres × DISASTER_AID_MAX_RATE_CENTS` (12000c) is folded into `evaluateDisasterAid`, so an exhausted cap returns `RECOVERY_CAP_EXCEEDED`.

## Observed (seed 1)

| Step | Call | Code | Observation |
|---|---|---|---|
| Second feed claim after a full 10-acre claim | `claim_disaster_aid { kind: 'feed', eventId: 'drought', acres: 10 }` | `CLAIM_DENIED` | `prior recoveries exhaust the cap …, recoveryCapCents 120000, priorRecoveryCents 120000`, state hash unchanged |
| Grazing claim (rate 6000c < cap 12000c, room remains) then repeat | first `OK` `60000c`; second | `ALREADY_FILED` | `dedupeKey: "disaster_aid:drought:0"`, state hash unchanged |
| Re-file documents identically | `file_disaster_aid_documents { lossDay: 103, acres: 10 }` | `OK` | state hash unchanged |
| Re-file with a later loss day (105) that shrinks the notice gap | `file_disaster_aid_documents { lossDay: 105 }` | `OK` | persisted filing still `lossDay 103`; **response echoes `lossDay 105`** (see 04) |
| Re-file with an earlier loss day (101) that widens the gap | `file_disaster_aid_documents { lossDay: 101 }` | `OK` | persisted filing rewritten to `lossDay 101` after a claim was already paid (see 04) |
| Partial feed claim (5 ac) against a 10 ac filing | `claim_disaster_aid { kind: 'feed', acres: 5 }` | `VALIDATION_ERROR` | `INVALID_LOSS` — a partial claim cannot be filed |

## Outcome

**Pass on payment ordering:** the dedupe key prevents a second payment on the grazing path, and the exhausted shared cap prevents one on the feed path; repeated claims leave state unchanged. Two response/state divergences on re-filing are recorded in [04-dispatcher-and-readout.md](04-dispatcher-and-readout.md).
