# Stage 5 — Malting band

Design intent: a malting-qualifying band must pay more at settlement.

Current source: `maltingBarleyQuality` is defined at `engine/crop-quality.ts:1561` with one live caller at `crop-completion.ts:1816` — not dead. Its `grade`/`valueFactor` set `maltingGrade` (`:1823`) and feed the lot grade/value (`:2233,2245`). The canonical table gives `malting: 0` haircut (`grade-discounts.ts:33`) versus `feed: 0.12` (`:40`), and the engine publishes `MALTING_PREMIUM_CENTS_PER_BU = 150` (`market-sale-paths.ts:293`), applied on the logistics sale path (`logistics.ts:1698-1704`). `get_quality_schedule` publishes the premium (`quotes.ts:380`).

Runtime probe: `qualityAdjustedPriceCents(10000,'malting')=10000`, `(10000,'feed')=8800`, `(10000,'light test weight')=9200`. [runtime-probed]

Verdict: **works** — the malting band pays more through grade/value. Missing `proteinInputs` silently selects feed (`crop-completion.ts:1824-1827`) — F16-04. [source-verified + runtime-probed]
