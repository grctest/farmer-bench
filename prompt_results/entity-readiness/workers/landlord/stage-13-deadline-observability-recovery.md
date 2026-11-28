# Stage 13 — Deadline observability and negotiation recovery

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Expiry/rounds published in status | `src/farmbench/tools/registry/advanced-systems-negotiation.ts:20-41` | source-verified |
| `RENT_RENEGOTIATION_EXPIRY_DAYS = 14` | `src/farmbench/engine/lease-engine.ts:976` | source-verified |
| `expireRentRenegotiations` closes pending | `src/farmbench/engine/lease-engine.ts:1358+` | source-verified |
| `EXPIRED` result on late offer | `src/farmbench/engine/negotiation.ts:380-385` | source-verified |
| No reopen tool in registry | `src/farmbench/tools/registry.ts:124-205` (no `reopen_*` registration) | source-verified |

## Complete trace

- Deadlines: offer expiry from profile (`expiry_days=14` for landlord), renegotiation deadline from `rentRenegotiationDeadline` (`lease-engine.ts:979-991`); both persisted.
- Observation: `get_negotiation_status`, `get_lease_status` and `buildObservation` expose deadlines; rejection codes `EXPIRED`/`PRECONDITION_FAILED` are non-destructive.
- Recovery: a fresh `open_negotiation` or new `negotiate_lease` is possible; reopening the same lapsed session is not (LD-04).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- 14-day expiry and notice published — yes. Missed offer returns specific code — yes.
- Lapsed offer reopenable through public tool — no (LD-04). Unanswered rent call recoverable — via new request only.

## Findings raised here

- LD-04 (Medium).
