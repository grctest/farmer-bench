# Advice-rumour-price-signal farmer - agent sales readiness audit

Lens: noisy advice and rumours with published accuracy, bias and lag should
improve sale timing. Fixed evidence setup: seed 1 (`--seed 1`), current
ruleset, standard opening scenario, horizon 365 days. Runtime is **not
re-probed**; every claim is source-verified.

## Overall verdict

**Partially functional.**

- Technical result: the advice loop is live. `PUBLISHED_ADVICE_SOURCES`
  carries real accuracy/bias/lag values (`src/farmbench/engine/info-network.ts:54-96`),
  `get_advice` charges cash and owner hours, stages a lagged signal
  (`src/farmbench/tools/registry/info-advice.ts:234-810`), and a delivered
  price signal is consumed by `sell_spot` through
  `adviceSalePriceMultiplier` inside the published 1% cap
  (`src/farmbench/engine/market-advice.ts:526-548`,
  `src/farmbench/tools/registry/markets-tool-sell-spot.ts:697`).
  `RUMOUR_RELIABILITY` publishes real bands and `seededBriefingRumours` is
  called by `get_observation` (`src/farmbench/engine/info-network.ts:173-190`,
  `:349-...`, `src/farmbench/tools/registry/observe.ts:347`).
- Economic result: the rumour layer is briefing-only - rumours are
  observations that never reach a signal or a sale, and their `confidence` is
  a seeded draw times the band, not a calibrated probability. The advice-led
  price edge is capped at 1% and only wired into `sell_spot`, not the elevator,
  direct-channel or contract paths.

Counts: Critical 0, High 0, Medium 1, Low 3 (see
[findings-and-fixes.md](findings-and-fixes.md)).

## Files

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-source-table.md](stage-2-source-table.md)
- [stage-3-advice-observation.md](stage-3-advice-observation.md)
- [stage-4-rumour-reliability.md](stage-4-rumour-reliability.md)
- [stage-5-tool-exposure.md](stage-5-tool-exposure.md)
- [stage-6-signal-to-sale.md](stage-6-signal-to-sale.md)
- [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)
- [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
