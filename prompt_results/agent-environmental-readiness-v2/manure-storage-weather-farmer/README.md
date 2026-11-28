# Manure storage-weather farmer — re-audit (current source)

Verdict: **WORKS — 3 findings** (1 medium, 2 low). Manure is simulated as stored matter: per-head accrual, a Night fill/drawdown/overflow/compost system, single-debit guards, state-issued variance gates, and an at-most-once settled export lot. No notice-only or double-credit seam remains.

Evidence labels: `[source-verified]` = direct current-source read with live-caller chain; `[runtime-probed]` = fixed-seed inline probe; `[committed-artifact]` = published design doc.

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Works (partial numeric detail) |
| 2 Accrual & single debit | [02-accrual-and-single-debit.md](02-accrual-and-single-debit.md) | Works |
| 3 Night effects | [03-night-effects.md](03-night-effects.md) | Works |
| 4 Compost gates | [04-compost-gates.md](04-compost-gates.md) | Works |
| 5 Export | [05-export.md](05-export.md) | Works |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 3 ranked findings |

Docs: `lat.md/environmental-systems.md#Manure storage and valorization`, `#Manure management`, `#Manure application`, `#Waste handling`, `lat.md/weather.md#Daily weather`; root `README.md`. [committed-artifact]

Harness: no live model provider; Bun is absent so dispatcher runs were not executed. Pure helpers probed with `node --experimental-strip-types` on seed `'1'`. [source-verified]
