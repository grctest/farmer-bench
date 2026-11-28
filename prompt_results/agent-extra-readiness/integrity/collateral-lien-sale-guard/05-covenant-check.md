# Stage 5 — Covenant check

Breaches must be evaluated on live state and NAV during the season.

## Intent (docs)

`lat.md/finance.md#...`: seven covenants, fixed thresholds, day-306 check.

## Source-verified

- `src/farmbench/engine/lender.ts#checkLenderCovenants:795-919` gates on `clock.day < COVENANT_CHECK_DAY` (`:800`, `COVENANT_CHECK_DAY = 306` at `:88`), builds inputs with `covenantInputsFromState:752-785` (NAV, cash, receivables, inventory, debt, payables, capex, insurance, marker). **[source-verified]**
- Live caller chain: `engine/finance/lending-night.ts#covenantsNight:163` → `engine/finance-system.ts:144` (Night tick). Filing is not required: the old "no filed documents → skip" early return is gone, and `file_lender_package`'s description was corrected in commit `d65e9624`. **[source-verified] [committed-artifact]**
- `covenantRemedy:401-419` has no live caller; its output is inlined inside `checkLenderCovenants:827-877` (fee, cure day, step-up). Public re-exports only. **[source-verified]**

## Runtime probe (seed 1) — [runtime-probed]

```
node ... -e "import {covenantRemedy,covenantResults,COVENANT_CHECK_DAY} from '.../lender.ts';
console.log(covenantRemedy(2)); console.log(COVENANT_CHECK_DAY);
console.log(covenantResults({... debtCents:0,navCents:0,currentLiabilitiesCents:0 ...}))"
→ {breached:true, waiverFeeCents:50000, rateStepUpPts:1, cureByDay:306}
→ 306
→ max_debt_to_nav observed:null (Infinity), min_current_ratio observed:null
```

## Verdict

**Works.** Live-state evaluation is real. Remaining defects are remedy shape (F5) and `Infinity → null` serialization (F6).
