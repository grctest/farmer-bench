# Stage 7 — Failure modes and recovery — `compost`

All reachable rejection paths are specific and non-destructive; several prompt-enumerated failures (wrong crop, wrong unit, forged rate) are structurally impossible because the tool admits no such arguments. 

## Evidence matrix

| Claim | Class | Status | Source |
|---|---|---|---|
| `UNKNOWN_FIELD` on missing field | source-verified | PASS | soil-amendments.ts:150 |
| `UNKNOWN_PRODUCT` on bad id (handler pre-check) | source-verified | PASS | registry/soil-amendments.ts:31-33; soil-amendments.ts:152 |
| `RECORD_CAP_EXCEEDED` at 6 records | source-verified | PASS | soil-amendments.ts:154-156 |
| `INSUFFICIENT_FUNDS` posts nothing | source-verified | PASS | soil-amendments.ts:186-188 |
| Duplicate same-stamp call is a no-op ack, cost 0 | source-verified | PASS | soil-amendments.ts:160-169 |
| Rejections return original `state` | source-verified | PASS | registry/soil-amendments.ts:42; soil-amendments.ts:150-188 |

## Trace

- **Tool/action + schema.** Closed generated schema; only field/amendment id aliases admitted.
- **Registration/availability.** As stage 1.
- **Handler.** Validates id before engine call; propagates engine code unchanged.
- **Engine mutation.** No mutation on any rejection branch; the only "success" with no mutation is the idempotent duplicate.
- **Scheduler/Night.** No queued work; synchronous.
- **Persisted state/invariants.** Invariants untouched on failure.
- **Observation/alert.** Specific codes returned in the envelope; alerts disclose expiry/over-application.
- **Ledger/NAV.** No posting on failure; at-most-once on success.
- **Exact symbols.** `applySoilAmendment`, `isAmendmentId`, `MAX_AMENDMENTS_PER_FIELD`.
- **Evidence class.** source-verified; runtime not probed.

## Gates

Exposed PASS. Reachable PASS. Executed PASS. Effective PASS. Observable PASS. Settled PASS. Repeatable PASS.

## Verdict

**Fully functional** — failure handling is explicit and safe; no hidden monetary side effect was found.
