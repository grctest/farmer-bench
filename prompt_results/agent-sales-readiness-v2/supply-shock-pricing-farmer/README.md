# Supply-shock-pricing farmer — agentic readiness audit

Audit of `prompts/sales-prompts/05-supply-shock-pricing-farmer.md` against the current
`src/` and `lat.md/` tree on 2026-12-28. The lens is narrow: whether input-side
fuel/fertilizer supply shocks are seeded, observable, correctly re-quoted and
settled through the public tool surface over a full 365-day season.

## Verdict (post-implementation, 2027-01-01)

**Pass.** All seven audited findings (F1–F7) are implemented and verified in the
current `src/` and `lat.md/` tree. Fertilizer rationing now enforces the 75%
cap with shortfall-based substitute recovery (`8,750` of `10,000` lb with
manure); hard/stress difficulty scales supply-shock frequency via
`shockFrequencyMultiplierFor`; seed 1 can exercise an input shock deterministically
through the new `supplyShockScenario` run-config option (and the prompt now names
`--seed 10` / `--seed 13`); `get_observation` publishes active supply-shock
detail inline; the sales slice reports `saleableLotsTotal` / dropped rows and
ranks marketable lots first; fertilizer suppliers carry `price_shock_events`;
and shock-expiry ticks no longer invoke a no-op revalidation path. The original
audit evidence below is preserved; see
[findings-and-fixes.md#implementation-status](findings-and-fixes.md#implementation-status)
for per-finding changes and test/probe evidence.

## Original audit verdict (2026-12-28)

**Conditional pass — the input-shock loop is live and settles real cash, but one
documented input-side mechanic is broken.** Fuel rationing and both price
re-quote paths (catalog supply shock plus seeded supplier price shock) are live
and land in cash; however, fertilizer rationing is mathematically neutralised by
`rationedSupplyQuantity`'s substitute-recovery formula, hard/stress difficulty
does not scale supply-shock probability, and the prompt-suggested seed 1 rolls
no supply shock in years 0–2.

- Technical support: **9/9** prompt anchors resolve (`rollSupplyShocks`,
  `createSupplyShockRecord`, `supplyShockPriceMultiplier`,
  `rationedSupplyQuantity`, `SUPPLIER_PRICE_SHOCK_PROBABILITY`,
  `SUPPLIER_PRICE_SHOCK_PCT`, `buildObservation`,
  `input-schema-fallbacks.ts/.json`, `shocks.json`) with live caller chains.
- Economic result: **runtime-probed** on fixed seed 10 (fuel shock) and seed 13
  (fertilizer + supplier-price shock); input orders settle the shocked
  `unitPriceCents` in cash and rationed quantity. Seed 1 is unexercised.
- 365-day result: **not completed** on seed 10. A passive farm goes `BANKRUPT`
  at day 156 (`insolvent`); the scripted farm-year driver stops at day 171.
  Shock settlement itself is verified on days 2–30 (cash, inventory, NAV,
  expiry).
- Material defects: F1 (High), F2/F3 (Medium), F4–F7 (Low) — see
  [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md) — source anchors, live-caller chains and probe index
- [01-orientation.md](01-orientation.md) — seeing active shocks and input quotes before a sale
- [02-shock-rolling.md](02-shock-rolling.md) — seeded catalog roll on the live tick
- [03-shock-record.md](03-shock-record.md) — record shape, magnitude and duration
- [04-price-multiplier.md](04-price-multiplier.md) — input-only re-quote and floor
- [05-rationing.md](05-rationing.md) — availability cap and the substitute defect
- [06-input-market-wiring.md](06-input-market-wiring.md) — supplier price shock on quote + order paths
- [07-caller-price-rejection.md](07-caller-price-rejection.md) — caller prices ignored before settlement
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — fixed-seed cash/NAV settlement evidence and the 365-day limit
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes

## Evidence classes

- `doc-verified` — root `README.md` and the non-test `lat.md/*.md` docs read.
- `source-verified` — symbol present, exported and traced to a live caller in
  `src/`.
- `derived` — exact seeded RNG draw (`rollSupplyShocks`) or pure-helper result.
- `runtime-probed` — fixed-seed dispatcher runs using the public tool surface;
  scripts and captured output are in `probes/`.

## Probe index

| Probe | Seed | Result |
|---|---|---|
| `probes/probe-supply-shock-roll.ts` | 1–60 scan | Seed 1 rolls no shocks in years 0–2; first fuel seed 10, first fertilizer seed 13 |
| `probes/probe-supply-shock-seed1.ts` | 1 | Dispatcher day-2 check: `active: []`, diesel 120 c/L, multiplier 1, ration 100 |
| `probes/probe-supply-shock-difficulty.ts` | n/a | Hard/stress derived multipliers 1.5 / 2.5 are ignored by supply-shock code |
| `probes/probe-supply-shock-orientation.seed10.ts` | 10 | Day-2 shock notice with `get_input_market`, active record, diesel 120→180, ration 60% |
| `probes/probe-supply-shock-full-year.seed10.ts` | 10 | Dispatcher probe: roll, rationed 45,000 L order, forged-price rejection, expiry; year loop stopped at day 30 (interrupted harness, no year-end) |
| `probes/probe-supply-shock-fertilizer.seed13.ts` | 13 | Fertilizer 1.8× quote and the substitute-rationing defect; supplier diesel shock 120→150 |
| `probes/probe-supply-shock-sale.seed10.ts` | 10 | Real corn sale during fuel shock: output quote unaffected, engine price settles |
| `probes/probe-supply-shock-full-year-365.seed10.ts` | 10 | 45,000 L shock order (24,300 filled), 100 L forged order; year walk reached day 157 then `BANKRUPT` (`persistent_negative_cash`) |
| `probes/probe-supply-shock-season.seed10.ts` | 10 | Clean season: day-2 100 L order fills 54 @ 180, day-30 expiry reset, day-90 snapshot, then `BANKRUPT` day 156 (`insolvent`) |
| `probes/probe-supply-shock-idle-burn.seed10.ts` | 10 | Engine-level idle burn: cash `-2,500`, debt `1,185,485`, NAV `714,280` at day 150 |
| `probes/probe-supply-shock-scripted-year.seed10.ts` | 10 | Scripted farm-year driver on seed 10: `completedYears: 0`, day 171, NAV `-1,602,536`, expired fuel shock |
| `probes/probe-supply-shock-fixes.ts` | 1/20/44 | Post-implementation recheck: F1 `8750/1250/true`; F2 stress rolls / standard does not; F3 scenario diesel `180`/`1.5×`/`60%`; F4 inline `activeSupplyShocks`; F6 `coop_standard` `priceShockApplied: true` |

