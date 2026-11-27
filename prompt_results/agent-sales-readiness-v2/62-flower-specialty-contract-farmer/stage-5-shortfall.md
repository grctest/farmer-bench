# Stage 5 — Shortfall

Intent: a missed or short delivery must trigger a real shortfall charge through `contractSettlementCents`, not a notice (`lat.md/marketing-channels#Forward contracts and collections`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below.

**Source symbols inspected:** `specialtyShortfallCents` (`engine/specialty-contracts.ts:1028-1051`), `shortfallPenaltyCentsPerUnit: 15` (`:964`), `contractSettlementCents` (`:169-183`; caller `markets-specialty.ts:1348`), settlement subtraction (`markets-specialty.ts:1394-1410`).

- `specialtyShortfallCents` returns `round(shortfallUnits × rate)` from the terms row; unknown programmes or non-positive shortfall charge zero (`:1038-1050`). It is called at `markets-specialty.ts:1401` with `shortfallUnits = max(0, contract.committedQuantity − quantity)` (`:1397-1400`), i.e. committed quantity recorded at signing, not caller input.
- The payable amount is `max(0, max(amount, ipSettlementCents) − oversupplyDiscount − shortfallPenalty)` (`:1405-1410`). This is a cash-level haircut before `postLedgerEntry`, not a warning.
- The response also reports `shortfallQuantity`/`shortfallPenaltyCents` (`:1598-1599`), so an agent can observe the charge.

**Verdict:** `works` — shortfall reduces cash at settlement.

**Findings:** none functional at this stage; runtime proof blocked (F-05).
