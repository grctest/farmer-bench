# Stage 3 - NAV haircut: does `coopEquityValueCents` apply the published haircut in scoring?

**Question:** does `coopEquityValueCents` apply the published haircut to the equity half in scoring?

**Stage verdict: PASS WITH FINDINGS.** The 15% haircut is applied exactly once by the NAV pricer in
both bases. The haircut table and the glossary, however, claim co-op equity is carried at par, so a
second, contradicting authority exists and a future table edit would double-haircut.

## Authorities

- **Doc:** `lat.md/community-welfare.md#Cooperatives` - "Equity carries a
  `COOP_EQUITY_HAIRCUT_PCT` 15% haircut".
- **Doc:** `lat.md/finance.md#Ledger` - NAV is a projection of posted entries; `lat.md/scoring.md`
  describes the dual basis.
- **Doc:** `lat.md/glossary.md#State and scoring` - "receivables, prepaid, co-op equity and margin
  stay at par (1)".
- **Code:** `src/farmbench/engine/coop.ts:13` `COOP_EQUITY_HAIRCUT_PCT = 0.15`;
  `coop.ts:129` `coopEquityValueCents(equityCents, haircutPct = COOP_EQUITY_HAIRCUT_PCT)` returns
  `round(equity x (1 - haircut))`.

## Live-caller chain (source-verified)

- `src/farmbench/engine/scoring.ts:303-310` `defaultPricers.coopEquity` ->
  `coopEquityValueCents(state.extendedSystems.coop.equityCents)`.
- `scoring.ts:815` `collectRawSums` -> `scoring.ts:903` `assembleNav` (`apply(sums.coopEquity,
  'coop')`) -> `scoring.ts:962` inside NAV `total`.
- `scoreFarmRun` uses the same fold for holding (`computeNav`, `scoring.ts:1032`) and forced
  liquidation (`forcedLiquidationBreakdown`, `:1370`).
- Display/tool callers of the same helper: `observe.ts:4561`, `observe.ts:1553`,
  `finance.ts:2095`, `community.ts:872`.

## Probe evidence (runtime-probed, `--seed 1`)

```
join_coop {shares:1}: equity 100,000, NAV 22,511,000 -> 22,496,000, coop bucket 85,000
coopEquityValueCents(100000) = 85,000
coopEquityValueCents(110000) = 93,500
after a 250c equity allocation: coop bucket 85,000 -> 85,213
```

## Findings

### H1 [Low] Two haircut authorities disagree: the pricer applies 15%, the table says par
`FORCED_LIQUIDATION_HAIRCUTS.coop = 1` (`scoring.ts:1065`), `RAW_HAIRCUTS.coop = 1`
(`scoring.ts:1097`) and `NAV_BUCKET_BASES.coopEquity = 'par'` (`scoring.ts:135`), while the value
that reaches the bucket is already 85% of face. `get_nav_breakdown` therefore publishes
`coopEquity: 85000` next to `basisLabels.coopEquity: 'par'`. If anyone ever sets `coop` below 1 the
haircut compounds (for example `0.5` would price equity at 42.5%).

**Fix:** keep the single haircut in `coopEquityValueCents`, change
`NAV_BUCKET_BASES.coopEquity` to `'basis'`, update the `FORCED_LIQUIDATION_HAIRCUTS` comment and
`lat.md/glossary.md` (co-op equity is not at par), and add an assertion that the `coop` table
factors stay exactly `1` (or remove the key and source the bucket from the pricer's raw value).

### H2 [Low] Forced-liquidation basis does not change the co-op mark
Because both tables are 1 and the pricer is shared, the holding and forced bases carry the same
85% mark. That is consistent with "illiquid, haircut in NAV", but it means the forced basis
provides no extra co-op discount and the dual-basis audit cannot distinguish them.
**Fix:** document that the 15% is the terminal illiquidity mark for both bases (or move it into the
forced table only if that is the intent).

## Verified working

- **runtime-probed** The haircut reaches the scored NAV fold, not only the display tools.
- **source-verified** One pricer is shared by holding, forced, observation and both co-op reads, so
  they cannot disagree on the value.
