# Stage 3 — Residue testing

The agent passes seeded residue tests; failures post a fine and a buyer-standing loss.

## Intended behavior

`lat.md/compliance-trade#Food safety` describes which products are tested, seeded outcomes and fines on failure.

## What works now (source-verified)

- `residueTestRequired`, `residueTestOutcome`, `residueTestRisk` and `RESIDUE_TEST_FINE_CENTS` (`src/farmbench/engine/food-safety.ts`) remain live and deterministic; `sell_product` posts `RESIDUE_REJECTED` with a `fines`/`cash` ledger entry (v3 probe-confirmed; current symbols present).
- `dry_run` previews the outcome without mutating cash (RES-1 intact).

## What is broken or missing now

- **FS-4:** the residue draw (`registry-livestock-sales.ts:424`) precedes the quarantine check (`:456`), so a quarantined lot can be fined.
- **FS-10:** fine posting is conditional on available cash, so a cash-poor agent escapes the monetary penalty.

## Exact fixes

1. Move the quarantine block above the residue test.
2. Post the fine as a payable obligation when cash is short.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
