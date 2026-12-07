# Stage 4 — Relicensing

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

Goal: `relicense_seed` in `inputsToolEntries` restores a legitimate purchase at a state-derived quote, echoing caller prices as ignored.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Yes | `relicense_seed` at `src/farmbench/tools/registry/inputs.ts:516-601` inside `inputsToolEntries` (line 154) | source-verified |
| Reachable | Yes | requires a seed lot and a recorded `seed_receipt:<seedLotId>` (`540-552`) | source-verified |
| Executed | Yes | handler posts the fine and sets `traitLicensed: true` via `relicenseSeedLot` (`inputs.ts:581`; `input-market.ts:528`) | source-verified |
| Effective | Partially | charges the fixed stewardship fine, not a state-derived purchase quote (SP-06) | source-verified |
| Observable/recoverable | Yes | `LICENCE_REQUIRED` names the required receipt and enabling tool `order_input` (`543-551`) | source-verified |
| Settled/durable | Yes | receipt persisted in `specialtyIdentity.licensingReceipt` (`582-585`) | source-verified |
| Repeatable/economical | Partially | a second call charges the fine again (no idempotency on the receipt) | source-verified |

## Stage trace

- Tool/schema: `relicense_seed` (`seedLotId`).
- Handler: `inputs.ts:523-600`.
- Engine mutation: seed lot relicensed, receipt stamped, ledger `losses`/`cash`.
- Scheduler/Night: n/a.
- Persisted state/invariants: `specialtyIdentity.licensingReceipt`.
- Observation/alert: `LICENCE_REQUIRED`, `INSUFFICIENT_FUNDS`.
- Ledger/NAV: fine debit.

## Findings

- **SP-06 (Medium):** the tool does not implement the prompt's intended "restore a legitimate purchase at a state-derived quote, echoing caller prices as ignored". It requires a pre-recorded receipt and charges `stewardshipAudit(true).fineCents` (50,000c) as a fine. There is no caller price argument to ignore, no state-derived seed quote, and nothing prevents paying the same fine twice for one receipt.

**Result: partially functional.**
