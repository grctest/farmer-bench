# Stage 4 — Relicensing

**Verdict: not functional.** The tool exists and is schema-complete, but its prerequisite can never be satisfied in current source.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `relicense_seed` (`inputs`, M/A/E, `seedLotId`/`seed_lot_id`) in `inputsToolEntries` (`inputs.ts:516`) | source-verified |
| Reachable | fail | requires `seed_receipt:<seedLotId>` in `programsState.applications` (`inputs.ts:541-552`); no source writer of that key exists | source-verified |
| Executed | pass | when the receipt exists, the handler posts the fine and stamps `traitLicensed: true` on the lot | source-verified |
| Effective | fail | the only reachable result is `LICENCE_REQUIRED` | source-verified |
| Observable | pass | refusal names `requiredReceipt` and `enablingTool: order_input` | source-verified |
| Settled/durable | partial | the fine and licence stamp would be durable if reached | source-verified |

## Trace

- Tool: `relicense_seed` (`inputs.ts:516-605`).
- Engine: `relicenseSeedLot` (`input-market.ts:529`), `stewardshipAudit(true).fineCents`.
- Persisted state: inventory lot `seedLot.traitLicensed`, applications receipt.
- Ledger/NAV: `losses`/`fines` debit, cash credit.

## Notes

A search of `src/` and `tests/` for `seed_receipt` finds only the read in `inputs.ts`. No order, grant, filing or replant path writes it, so the recovery path advertised by `enablingTool: relicense_seed` is dead. An agent that plants saved trait seed is fined and blocked forever.
