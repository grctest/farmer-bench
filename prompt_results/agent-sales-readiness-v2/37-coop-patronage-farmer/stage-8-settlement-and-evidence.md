# Stage 8 — Settlement and evidence

The lens asks whether patronage cash, equity, haircut and failure loss actually land in cash, receivables, NAV or buyer standing over a fixed-seed year. In code the cash and NAV flows are real; standing is untouched and no committed artifact exercises a co-op season.

## What works

- Cash leg: `transfers-night.ts:65-80` debits `cash` and credits `coop_patronage`; `finance.cashCents` is rebuilt from the ledger by `applyEffects` (`:62-103`). `profitAndLossCents` includes the `coop_patronage` income account, and `taxableIncomeIncludingPatronageCents` (`:23-39`) makes it taxable when received.
- Equity leg: `coop_equity` is a real ledger asset (`src/farmbench/engine/ledger.ts`) debited at `transfers-night.ts:81-100` and credited back on failure (`coop-system.ts:185-204`); NAV reads state equity through the haircut pricer (`scoring.ts:146-147,404,490-511`).
- Capital calls remove cash and add equity (`coop-system.ts:105-139`); the failure write-down clears the asset and zeroes state equity (`:177-224`). These are genuine state mutations, not notices.

## What is broken or missing for an AI agent

- No buyer-standing or receivable effect: `recordSaleReputation` is absent from the patronage path (`transfers-night.ts:42-120`), so one of the four requested settlement sinks stays dark. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]
- No committed co-op artifact: `docs/reference/scripted-year-baseline.json:47-334` lists 13 mechanic scenarios and none is co-op; `src/farmbench/runner/scripted.ts` invokes no co-op tool. The year profit figures (`:14-44`: −470,673 / +883,993 / +1,511,275) come from generic grain sales.
- `scripts/check-reference-year.ts` verifies NAV/profit/lots/hashes but not patronage cash, equity, haircut or failure deltas, so a regression in the Night posting would not fail the reference gate.
- Three `--seed 1` probes were EIO-blocked before dispatch, so no runtime confirmation of a day-365 posting was obtainable.

## How to fix

1. Add a `coop_patronage_year` driver that joins, sells, posts patronage, pays a call and records a failure on seed 1, publishing cash, ledger balances, equity, haircut NAV and standing deltas.
2. Extend `scripts/check-reference-year.ts` to assert those deltas and the once-per-year guard.
3. Re-run the probe on a healthy mount and replace the EIO note with observed tool codes. [[lat.md/validity-evidence#Baselines]]

## Evidence

`transfers-night.ts:23-39,42-120`; `coop-system.ts:105-139,177-224`; `scoring.ts:146-147,404,490-511`; `docs/reference/scripted-year-baseline.json:14-44,47-334`; `src/farmbench/runner/scripted.ts`; probe errors recorded in stage 7. Source/artifact-verified; no probe result. [[lat.md/validity-evidence#Baselines]]
