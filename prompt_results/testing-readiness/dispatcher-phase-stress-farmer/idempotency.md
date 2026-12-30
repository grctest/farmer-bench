# Stage 3 — Idempotency

## Scope

Content-addressed idempotency keys, reused `callId` with identical or changed arguments, duplicate mutation suppression, `MAX_CALL_ID_CHARS`, and batch dedupe metadata.

## Documented contract

- `lat.md/tools.md` (Dispatcher sessions): the idempotency key combines `callId` with a content hash of tool name, arguments, phase and round, so a reused id with different arguments cannot replay a stale result. Duplicate batches/replays are safe.
- `lat.md/runner-internals.md` (Guards, limits, and validation): `MAX_CALL_ID_CHARS` = 256.
- `lat.md/error-model.md` (Tool result codes): validation failures are structured rejections.
- `lat.md/public-api.md` (Tool envelopes): sessions keep a per-session idempotency map of envelopes.

## Source inspected

- `src/farmbench/runner/dispatcher.ts#idempotencyKey`, `#invokeTool`, `#invokeToolInternal`, `#invokeToolDispatch` (call-id fingerprint map, `CALL_ID_CONFLICT`, cache lookup), `#invokeBatch` (preCached/dedupe mapping).
- `src/farmbench/runner/limits.ts#MAX_CALL_ID_CHARS`.

## Runtime observations (seed `1`)

Probes: `probes/probe-targeted.seed1.ts` (idempotency section, immediate point-in-time counters) and `probes/probe-dispatcher-stress.seed1.ts` (section `idempotency`).

### Replay with identical callId and args

| Step | Code | Status | roundsUsed | transcriptLength | Envelope identity |
|---|---|---|---|---|---|
| `get_observation` callId `idem` | `OK` | `ok` | 1 | 1 | — |
| same call replayed | `OK` | `ok` | 1 | 1 | same object (`sameEnvelope: true`) |

State hash stayed `05f4e207cc50c37cb50d3d7670b796df3d6a253896de6602945275403f490c29`. The replay returned the cached envelope without charging a round or appending a transcript entry.

### Reused callId with changed arguments

`get_upcoming_obligations({horizonDays: 7})` reusing callId `idem` returned:

- `code: VALIDATION_ERROR`, `status: rejected`, `dedupe: "conflict"`
- `data.reason: "CALL_ID_CONFLICT"` with distinct `originalFingerprint` and `newFingerprint`
- `roundsUsed` unchanged at 1 (the conflict path passes `chargeRound: false`).

### Over-long callId

A 257-character `callId` (`MAX_CALL_ID_CHARS + 1`) returned `VALIDATION_ERROR` with `reason: "callId exceeds 256 characters"`. The envelope charged a round (`roundsUsed` 1 → 2), unlike the conflict path; this is consistent with treating malformed calls as rounds but is worth noting for budget accounting.

### Duplicate mutation does not double-post

`start_work_order({fieldId:"F-001", operation:"till"})` with callId `work-once` twice:

- Before: `workOrders.length` 0; after first: 1; after duplicate: 1.
- Both envelopes are `OK` with the same state hash `b9e4141bc730a634b9ca5458edae47b7a75b96283b3c2cd960aa1155e346379c`.
- Transcript length stayed 1; the second call did not charge a round or re-run the handler.

### Batch dedupe without callIds

A batch of two identical `get_observation` calls (no callId) returned `dedupe: "fresh"` then `dedupe: "cached"` over the same content key at the same round; the transcript grew by one entry only. State hash unchanged `05f4e207cc50c37cb50d3d7670b796df3d6a253896de6602945275403f490c29`.

**Telemetry quirk:** inside the batch the fresh first result reported `roundsUsed: 1, roundsLeft: 9`, while the cached duplicate reported `roundsUsed: 0, roundsLeft: 10`. `invokeBatch` skips `withCurrentRoundMetadata` for replayed entries. This is a display inconsistency, not a state or budget error (see [findings-and-fixes.md](findings-and-fixes.md) F-6).

## Verdict for stage 3

**Pass.** Replay, call-id conflict detection, call-id length limiting, and duplicate-mutation suppression all work as documented. The only defect is stale round metadata on cached batch entries.
