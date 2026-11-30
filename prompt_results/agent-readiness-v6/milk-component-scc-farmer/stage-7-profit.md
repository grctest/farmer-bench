# Stage 7 — Profit (milk-quality farmer)

**Stage verdict: Not verifiable.** Source confirms dumped units, realized price, inventory, cash and NAV settle; persona profitability is not established.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Dumped units and realized price reach cash/NAV | `tankDumpShare:317`, `milkSettlementValueCents:674`, `postLedgerEntry:141`, `scoreFarmRun:968` | source-verified | pass (mechanics) |
| Safe-integer milk, unique lot ids, cash/ledger agreement | `assertStateInvariants:115` | source-verified | pass |
| Premium-vs-warm-vs-missed-milking counterfactual | lens `18-milk-components-scc-farmer` (seed 3, metric cash, delta 55910) `docs/reference/scripted-year-baseline.json` | committed-artifact | MC-04 (Low) |

## Complete trace

- **Public tools / registration / handlers:** all dairy/sale tools above.
- **Engine → Night → settlement:** `dairyTankTick:343`, `milkComponentPricing:727`, `postLedgerEntry:141`.
- **Persisted state / invariants:** bounded lots, safe-integer quantities, `assertStateInvariants:115`.
- **Observation / alerts:** component/SCC/tank readouts.
- **Ledger / NAV:** `scoreFarmRun:968`.
- **Repeatability:** not runtime-probed.

**MC-04 (Low):** publish a fixed-seed milk-quality lens with a reviewed floor. Positive: premium strategy shows a positive realized-price/NAV delta. Negative: warm/withdrawn strategy shows dump/rejection losses. Economic viability remains **Not verifiable**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) MC-04 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/dairy-operations.ts#headWeightedTankTempC`, `src/farmbench/engine/dairy-operations.ts#milkSccDiscountFactor`.
Changed files: `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/herd-health-programme.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
