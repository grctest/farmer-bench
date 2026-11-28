# Stage 10 — Interaction with land, finance and events

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Lease binds parcel/field | `src/farmbench/engine/lease-engine.ts:159-229` | source-verified |
| Lease audit allows one active lease per parcel/field | `src/farmbench/engine/state/invariants.ts:1147-1163` | source-verified |
| Renewal on notice day mutates persisted lease | `src/farmbench/engine/lease-engine.ts:1189+` | source-verified |
| Land events seed from catalog | `src/farmbench/catalog/data/events/events.json`, `engine/events.ts` | source-verified |
| Crop-share output sale via settlement channel | `src/farmbench/engine/lease-engine.ts:1023+`, `engine/market-sale-paths.ts` | source-verified |

## Complete trace

- Lease references `parcelId` and optional `pastureFieldId`; `assertStateInvariants` rejects duplicate active parcel/field leases (`invariants.ts:1147-1163`).
- Night renewal/notice flow writes new term state (`lease-engine.ts:1189+`, `leases.ts:1463+`).
- Events mutate persisted state via `applyCommunityComplaintEvents` analogue and Night systems; crop-share settlement uses graded price gates (`market-sale-paths.ts#settledLotPriceCents`).
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Lease binds real field — yes. Set-asides/conservation persist — yes. Events mutate state — yes.
- No lease path bypasses grade/price gates — sale path is the shared graded one.

## Findings raised here

- LD-03 (Medium) (conservation breach consequence).
