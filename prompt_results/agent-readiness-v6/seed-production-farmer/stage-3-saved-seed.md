# Stage 3 — Saved seed

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `SAVED_TRAIT_SEED_FINE_CENTS` posts once and `plantingBlocked` refuses a saved-seed replant.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | planting creation and activation paths | source-verified |
| Reachable | Yes | a seed lot with `seedLot.traitLicensed === false` | source-verified |
| Executed | Yes | `postStewardshipFine` at `src/farmbench/tools/registry-work-order-planting.ts:1069` and `registry-work-order-activation.ts:664` | source-verified |
| Effective | Partially | refusal is real, but the activation flag check trusts caller input (SP-01) | source-verified |
| Observable/recoverable | Yes | `LICENSE_REQUIRED` with `enablingTool: relicense_seed` (`registry-work-order-planting.ts:1072-1078`) | source-verified |
| Settled/durable | Partially | fine posts to `fines`/`cash`, but no per-lot idempotency stamp (SP-01) | source-verified |
| Repeatable/economical | Partially | repeated calls can post the fine again | source-verified |

## Stage trace

- Tool/action: `plant_field` / `create_planting_work_order` / `activate_work_order`.
- Handler: planting creation; activation.
- Engine mutation: `postStewardshipFine` posts `fines` debit / `cash` credit (`src/farmbench/engine/specialty-contracts.ts:650-677`).
- Scheduler/Night: n/a.
- Persisted state/invariants: lot `seedLot.traitLicensed`.
- Observation/alert: `LICENSE_REQUIRED`.
- Ledger/NAV: fine reduces cash.

## Findings

- **SP-01 (Medium):** the fine is not idempotent per lot. `postStewardshipFine` has no lot key and no stamp on the seed lot, and it is called from both planting creation (`1069`) and activation (`664`); the same lot can be fined twice, and the activation flag path reads caller-supplied `usedSavedTraitSeed`/`savedTraitSeed` (`registry-work-order-activation.ts:642-645`) instead of state.
- `plantingBlocked` (`specialty-contracts.ts:386`) is a pure boolean on that caller flag, so a false flag bypasses the flag branch (the named-lot `traitLicensed` branch still catches a real lot).

**Result: partially functional.**
