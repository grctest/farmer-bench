# Stage 14 — Year-boundary lease continuity

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Lease agreements persisted in `state.leases` | `src/farmbench/engine/lease-engine.ts:47-83` | source-verified |
| Term window 1..365 | `src/farmbench/engine/lease-engine.ts:269-307` | source-verified |
| Renewal from persisted standing | `src/farmbench/engine/lease-engine.ts:1189+`, `scoring.ts:426` | source-verified |
| Duplicate lease/parcel rejected | `src/farmbench/engine/state/invariants.ts:1147-1163` | source-verified |
| Renegotiation expiry closed at boundary | `src/farmbench/engine/lease-engine.ts:1409+` | source-verified |

## Complete trace

- `leaseTermWindow`/`leaseNoticeSchedule` wrap on 365-day year; renewal writes a new term into the same persisted agreement rather than duplicating it.
- `assertStateInvariants` rejects a second active lease on the same parcel/field and an installment that vanished.
- Next-season negotiation opens from persisted named-lessor score via `landlordReputationKey` for lease paths; `open_negotiation` still reads generic key (LD-01).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Lease/standing/crop-share obligation carry across boundary — source supports. No duplication/erasure — invariant supports.
- Next season negotiation starts from persisted standing — lease path yes, `open_negotiation` no (LD-01).

## Findings raised here

- LD-01 (High).
