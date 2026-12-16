# Stage 3 — Saved seed

**Verdict: partially functional.** The licence-breach fine and planting refusal are live, but the fine is not idempotent per lot and the flag is partly caller-controlled.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `plant_field` (seedLotId) and `activate_work_order` | source-verified |
| Reachable | pass | an unlicensed saved-seed lot in inventory | source-verified |
| Executed | pass | lot `traitLicensed === false` checked at planting (`registry-work-order-planting.ts:1098-1114`) and activation (`registry-work-order-activation.ts:650-665`) | source-verified |
| Effective | pass | `SAVED_TRAIT_SEED_FINE_CENTS` = 50,000 posted, planting refused with `LICENSE_REQUIRED` and `enablingTool: relicense_seed` | source-verified |
| Observable | pass | refusal names the fine and the enabling tool | source-verified |
| Settled/durable | partial | `postLedgerEntry` has no once key; both paths can post the same fine for the same lot (SP-C) | source-verified |

## Trace

- Engine: `plantingBlocked` (381), `postStewardshipFine` (633), `stewardshipAudit`, `traitLicensed`.
- Tools: `plant_field`, `activate_work_order`.
- Ledger/NAV: `fines` debit / `cash` credit.

## Notes

- SP-C: create-time and activation-time checks each call `postStewardshipFine(state, clock, true)`; neither carries a lot key, so a queued order could be fined at creation and again at activation.
- SP-E: activation also accepts caller `usedSavedTraitSeed`/`savedTraitSeed` booleans; they can only cause a refusal (safe direction), while the lot check is authoritative.
