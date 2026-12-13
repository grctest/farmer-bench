# Stage 3 - NAV haircut

**Question:** does `coopEquityValueCents` apply the published haircut to the equity half in scoring?

**Answer:** yes, in both NAV bases.

## What works (source-verified)

- `coopEquityValueCents(equityCents, haircutPct = COOP_EQUITY_HAIRCUT_PCT)` returns `round(equity × (1 − 0.15))` (`src/farmbench/engine/coop.ts:134-145`; `COOP_EQUITY_HAIRCUT_PCT = 0.15` at `:17`).
- `computeNav`'s pricer map uses it for the `coopEquity` bucket (`src/farmbench/engine/scoring.ts:280-328`, `:847`, `:883`), and the bucket's haircut factor is 1 in both bases (`FORCED_LIQUIDATION_HAIRCUTS.coop = 1`, `:1095`; `RAW_HAIRCUTS.coop = 1`, `:1127`), so the 15% is applied once by the pricer and not again by `assembleNav` (`:920`, `:994`).
- The invariant requires `coop.equityCents` to equal the `coop_equity` ledger balance (`src/farmbench/engine/state/invariants.ts:253-294`), so the haircut is applied to an audited asset.
- `lat.md/community-welfare.md` (`Cooperatives`) documents the 15% haircut.

## What is broken or missing for an agent

- **The bucket factor of 1 can be misread as "no haircut".** The haircut lives in the pricer, not the bucket table; `lat.md/scoring.md` explains that a factor of 1 is an auditable no-haircut decision, but for co-op equity the value is already haircut. This is a documentation trap, not a valuation bug.
- **The equity half is also recognised as taxable income when allocated.** Both the cash and equity halves credit `coop_patronage` (`community.ts:749-782`), which `taxableIncomeIncludingPatronageCents` includes (`transfers-night.ts:36-57`), while the equity half is simultaneously an asset haircut 15% in NAV. That matches real patronage-dividend tax treatment (qualified allocations are taxable when allocated) but the agent should see both effects in the readout; it currently sees `taxableIncomeCents` and `valueCents` separately without a note.
- **No defect found in the haircut application itself.**

## How to fix

- Document on the `coop` bucket that the haircut is applied by the pricer.
- Add a short note to the co-op observation that the equity allocation is both taxable and haircut-valued.

## Evidence

- Source symbols: `coopEquityValueCents`, `coopEquityFromState`, `computeNav`, `FORCED_LIQUIDATION_HAIRCUTS`.
- Live-caller chain: `computeNav` (`scoring.ts:1063`) -> `navCore` -> pricer `coopEquity` (`:327-328`) -> `assembleNav` (`:935`).
- No dispatcher probe was run.
