# 08 — Evidence and settlement

## Question

Does a fixed-seed 365-day year show cash and ledger reconciling at every posting,
or is the check advisory?

## Verdict

**Reconciled and live, not advisory.** The observed `--seed 1` run reconciled at
every measured point across 43 postings and 15 days, and the committed seed-1
reference artifact reports `ledgerBalanced: true` for all 12 mechanic scenarios.
A full 365-day live dispatcher year was not run here (cost limitation).

## Evidence A — live `--seed 1` dispatcher probe

`probes/probe-ledger-cash.seed1.out`:

| Aggregate | Value |
|---|---|
| `final.allReconciled` | true |
| final clock | day 15 afternoon (tick 57) |
| final postings | 43 |
| final `finance.cashCents` | 11,791,064 |
| final `ledgerCashCents` | 11,791,064 |
| final `ledgerBalanced` | true |
| final hub | `{ ok: true }` |

Measured sequence (cash vs ledger cash):

- orientation: 10,000,000 = 10,000,000 (reconciled)
- after `sell_machine`: 10,312,375 = 10,312,375
- after deferred-pay delivery: 10,312,375 = 10,312,375 (receivables 460,000)
- after deferred-pay settlement: 10,694,268 = 10,694,268 (receivables 0)
- after operating-line draw: 11,194,268 = 11,194,268
- after equipment-term request: 10,994,268 = 10,994,268 (200,000c down payment)
- after day-13 Night disbursement: 11,792,664 = 11,792,664
- after Night close: 11,791,064 = 11,791,064

## Evidence B — committed seed-1 year-scale artifact

`docs/reference/scripted-year-baseline.json` (read, not re-executed):

- seed-1 year attempt: `outcome: completed`, `finalHash:
  362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`,
  `terminalNavCents: 12064668`, `profitCents: -23045970`, `harvestedCropLots: 0`.
- 12 mechanic scenarios, all with `ledgerBalanced: true`; the seed-1
  `pulse_grain_sale` scenario drives `sell_spot` with `OK` and
  `targetValueFlowCents: 46000` on the `cash` account.
- This is evidence that the ledger-balanced result holds at year scale, but it
  is a committed artifact, not an online probe; it was re-read and summarized
  here.

## Evidence C — doc-level guarantees

- `lat.md/finance.md#Ledger` states every posting is balanced and
  `assertLedgerBalanced` guards every state check.
- `lat.md/invariants.md#Invariant hub` states the hub requires ledger cash equal
  to `finance.cashCents` and term loans to `termLoans`.
- `lat.md/finance-night.md` documents the ordered Night settlement pipeline.
- `lat.md/validity.md` documents the V-gates and reference evidence; no
  reconciliation-specific gate is asserted beyond the reference artifact.

## Limitation

A full 365-day live dispatcher run is impractical in this environment (roughly
10–60 s per simulated day). The year-scale claim therefore relies on the
committed seed-1 artifact and the live 15-day probe; any regression that only
appears after day 15 and before day 365 would not be caught by this pass.

## Out-of-lens note

The seed-1 reference year is unprofitable and harvested no crop lots. The audit
brief explicitly excludes broad profitability from this lens; recorded only so a
reader does not mistake `ledgerBalanced: true` for a profitable year.

## Evidence class

`runtime-probed`, `source-verified`, `doc-verified`, `not-probed` (365-day live run).

