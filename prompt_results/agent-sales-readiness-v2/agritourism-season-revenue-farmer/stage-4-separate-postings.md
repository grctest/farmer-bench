# Stage 4 — Separate postings

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/finance.md#Ledger`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source posts revenue `cash` debit / `other_income` credit (`:499-511`) and labour `custom_work` debit / `cash` credit (`:512-524`), then adjusts standing (`:525-530`).
- Source symbols inspected: `engine/diversified-enterprises.ts#hostAgritourism` (`:499-530`), `engine/ledger.ts#postLedgerEntry`, `engine/diversified-enterprises.ts#adjustNeighbourStanding`.

Owner-hour conflict is checked inline before posting (`:459-471`); the two postings are balanced and separate from revenue.
