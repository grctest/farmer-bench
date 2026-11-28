# Stage 7 — Safety and compliance analogue: conservation restrictions and clawbacks

**Verdict: Partially functional.** Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Restriction stored on lease | `src/farmbench/engine/lease-engine.ts:40-47,159-201` | source-verified |
| `applyLeaseClawback` posts balanced fine/cash | `src/farmbench/engine/lease-engine.ts:1293-1355` | source-verified |
| Clawback capped by cash, zero-cash no-op | `src/farmbench/engine/lease-engine.ts:1311-1315` | source-verified |
| Night trigger = any standing crop | `src/farmbench/engine/finance/transfers-night.ts:317-323` | source-verified |
| Notice `LEASE_CLARITY_BREACH` | `src/farmbench/engine/lease-engine.ts:1340-1353` | source-verified |

## Complete trace

- Night pass finds active lease with `conservationRestriction` on CRP-enrolled parcel; `breached` = any field with `cropStand` (`transfers-night.ts:310-323`) → `applyLeaseClawback`.
- Handler clamps debit to cash; posts `fines` debit / `cash` credit and a deduplicated notice; zero cash returns unchanged state (LD-03).
- Restriction code appears only in the notice text, not as the trigger condition.
- Evidence: source-verified; no dispatcher probe.

## §3 specific checks

- Restriction is a persisted field on the lease — yes.
- Breach triggers ledger clawback rather than notice-only — only when cash > 0 (LD-03).
- Notice/renewal dates observable via lease tools (`leases.ts:1413+`).
- Obligations persist across ticks/year — lease state persisted.

## Findings raised here

- LD-03 (Medium).
