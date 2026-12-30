# Stage 8 — Settlement and evidence

*Does a fixed-seed 365-day run show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?*

## Verdict

The co-op patronage tech tree is **live, reachable and observable**. In a
fixed-seed (`--seed 1`) run the value lands in real cash, real equity, a
haircut-valued NAV bucket, taxable income and buyer/neighbour standing.

## Fixed-seed run summary (`run/probe-coop-season.output.txt`)

| Event | Date | Observed effect |
|---|---|---|
| `join_coop` | day 1 | cash 10,000,000 → 9,900,000; equity 0 → 100,000; NAV `coopEquity` 85,000 |
| engine capital call issued | day 30 Night | `COOPCALL-ENGINE-0`, 10,000c, due day 44 |
| call settled | day 44 Night | ledger cash −10,000, equity +10,000; NAV `coopEquity` 93,500 |
| `deliver_to_coop` 5,000 bu | day 360 | cash +225,000; `deliveredBushels` 5,000; `patronageDueCents` 25,000 |
| `patronageNight` | day 365 Night | cash leg 12,500 + equity leg 12,500 posted; both to `coop_patronage`; taxable income +25,000 |
| `record_coop_failure` + Night | day 365 (year 1) | ledger + state equity 122,500 → 0; NAV `coopEquity` 104,125 → 0; shares → 0; standing −15 |

Key numbers:

- Cash half: ledger `cash` debit 12,500 (day 365).
- Equity half: ledger `coop_equity` debit 12,500 (day 365).
- NAV haircut: `coopEquity` bucket is 85% of persisted equity at every step.
- Taxable income: `taxableIncomeIncludingPatronageCents` 225,000 → 250,000
  (both legs taxed on receipt).
- Standing: co-op counterparty standing rose 70 → 72 on delivery and neighbour
  standing moved with it; failure docked 15.

## Ancillary probes

- `run/probe-coop-call-tools.output.txt`: schedule/defer/pay tool path —
  caller terms ignored, duplicate schedule refused, defer shifted due date 7
  days, pay moved cash −10,000 / equity +10,000.
- `run/probe-coop-gating.output.txt`: post-failure and post-departure
  `deliver_to_coop` still returned `OK`; a failed member was re-credited
  patronage equity and could be delivered again; repeated `leave_coop` docked
  standing every call.

## What works

- The full loop settles through real ledger postings and state mutations.
- Nothing on the core patronage path is advisory-only.

## What is broken or missing for an agent

- The post-failure/post-departure membership gate is missing from the mutating
  tools and `patronageNight` (see `findings-and-fixes.md` F1/F2). The value is
  real, but an inactive member can still access part of it.

## Evidence classes

- `source-verified`: every symbol cited in Stages 1–7 (file/symbol chain and
  live caller).
- `runtime-probed`: `--seed 1` dispatcher probes in `run/` (documented clock
  jumps and one injected 5,000 bu corn lot; see `verification.md`).
