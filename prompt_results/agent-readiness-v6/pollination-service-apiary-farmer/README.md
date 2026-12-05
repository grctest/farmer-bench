# Pollination-service apiary farmer — audit (prompt 100)

Scope: narrow rent-out pollination enterprise (no honey goal), full 365-day season lens.
Seed/ruleset/horizon recorded: seed `42` (persona choice; no runtime run made), single
ruleset `realism_v1` baseline (README.md:13), standard opening state, horizon = year 0
(365 days). Runtime was NOT re-probed (no shell/tests/providers run, per operator
instructions); every claim is labelled **source-verified**, **committed-artifact**
(existing tests/docs in repo), or **historical** (prompt §Current notes).

## Verdict

- **Technical: PARTIALLY FUNCTIONAL.** Contract exposure → reservation → fee → yield →
  Night settlement → invariants is wired end-to-end in current source. Two blockers
  remain: a repeatable accept→cancel deposit-retention mint (F100-03, Critical) and
  settled-contract colony removal breaking the invariant (F100-04, High).
- **Economic: NOT PROVEN.** Fee band is 6,500–9,000 cents/hive (midpoint 7,750;
  seeded bid factor 0.9–1.1 ⇒ 6,975–8,525). Colony capital, winter loss (25–35%),
  treatment (800c/hive) and feed are real costs; per-hive honey opportunity
  (midpoint 65 lb) dwarfs the rental fee if honey were sold. Source arithmetic
  alone cannot prove seasonal profit.

## Documents (one per §3 stage)

- `01-contract-exposure.md` — offers/accept/inspect/cancel exposure
- `02-colony-reservation.md` — colony reservation onto the field
- `03-fee-authority.md` — calibrated fee vs caller override
- `04-yield-contribution.md` — pollinationFactor at flowering/harvest, booking fee
- `05-recurrence-and-invariants.md` — tick/year-boundary durability
- `findings-and-fixes.md` — ranked findings, exact fixes, proposed +/- regressions
- `verification.md` — methods, symbol existence, limitations

## Headline re-verification of prompt notes

- F100-01 (rent-out revenue direction): **resolved, source-verified** —
  `bees.ts` branches on `direction === 'rent-out'`, posts debit cash / credit
  `custom_work`, cash synced from ledger.
- F100-02 (`cancel_contract` missing from `invokeApiaryTool` routing): **resolved
  in current source** — the prompt note is stale. Routing includes
  `cancel_contract` (`apiary.ts:20-27`); a committed test pins it
  (committed-artifact). Not re-reported as open; its replacement risk is F100-03.
