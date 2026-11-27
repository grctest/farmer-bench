# Stage 10 — When to harvest, sell and cull, and price by grade

Verdict: **Partially functional** (Exposed ✓, Reachable ✓, Executed ✓, Effective partial — HB-01/HB-13, Observable ✓, Settled partial, Repeatable ✓). Findings: HB-01, HB-13, HB-11.

## Public tool/action and exact schema

- `manage_bees action=harvest` (evening-only) with `moisturePct`/`floralPurityPct`/`smokeTaintPct`/`crystallized` admitted by the generated closed schema — the caller-grade defect HB-01.
- `sell_product product=honey_extracted qty=<int lb> channel=spot|auction|processor` (`tools/registry/markets.ts:540-545`, closed schema with `product`, `qty`/`quantity`, `channel`).
- `manage_bees action=sell_honey|sell|trade` routes through `honeyTradeBlocked` first (`tools/livestock/apiary.ts:27-35`).
- `manage_bees action=clean_storage`, `treat`, `harvest` are the pre-sale cull/recovery levers; no dedicated `cull_colony` tool exists — a queenless/mite-ridden/starved colony is handled by `requeen`, `treat` or `feed`, and is excluded from `effectiveHives` automatically (`bees.ts:591-605`).

## Registration and availability predicate

`sell_product` is livestock-domain-gated (`registry.ts:485-495`; `active-domains.ts:16-18` does not add `livestock` for a pure apiary), while the apiary-local sale actions have no domain gate. Harvest requires `state.clock.phase === 'evening'` (`registry-apiary-harvest.ts:60-66`) and no colony inside a withdrawal window (`:75-97`). Sale requires no active withdrawal via `honeyTradeBlocked` (`registry-apiary-harvest.ts:35-51`) and `apiarySaleBlocked` (`food-safety.ts:397-411`).

## Handler

`harvestApiaryHoney` builds one graded lot at the worst earned grade and posts inventory value + extraction wage (`registry-apiary-harvest.ts:237-335`). `sellLivestockProduct` (`registry-livestock-sales.ts:257-1416`) rejects caller price keys via `PRODUCT_PRICE_ARGS:156-166`, ignores caller quality labels (`:267-281`), checks withdrawal/lot holds (`:312-315,384-395`), applies the state-derived apiary multiplier and lot grade (`:403-430`), and settles inventory → cash. `honeyTradeBlocked` is also called by `markets.ts:613`, `market-channels.ts:493`, `community.ts:223`, so all documented outlets share the withdrawal gate.

## Engine mutation

Grade arithmetic and multipliers as in stage 8. A 25,000¢ hive is debited once at establishment (`registry-livestock-bees.ts:161-177`); splits divide the parent's `valueCents` by population ratio (`registry-livestock-bees-actions.ts:968-1009`), so no second 25,000¢ sale exists. Too-early harvest can only be expressed by caller `moisturePct` today because moisture is a persisted derived field (`bees-winter-storage.ts:117-129`) that the caller can override at harvest (HB-01). Too-late harvest faces smoke-taint downgrade and winter deficit (`bees.ts:1143-1163`).

## Scheduler / Night caller

Harvest is synchronous in evening; sale is synchronous; the nightly tick applies withdrawal holds, smoke taint and winter loss, and settles contracts. No scheduler capacity binding for harvest labour (HB-04), though `extractionLabour` charges a catalog-derived wage.

## Persisted state and invariants

Lot `grade`, `valueCents`, `lotHoldUntilTick` persist in inventory; apiary entries carry `honeyGrade`, `buyerStanding`, `chainAudit` (`.chainAudit` bounded to 64 rows, `invariants-livestock.ts:381-411`). Withdrawal/lot-hold integers are validated at `:324-326` and `food-safety.ts:367-383`.

## Observation / alert

`get_apiary_quality` exposes grade and `honeyWithdrawalActive` (`foundation.ts:571-589`); `get_bee_treatment_guard` reports `honeySaleBlocked`, `lotHoldActive`, `withdrawalDaysRemaining` and the enabling tool (`tools/livestock/bees.ts:64-88`); harvest data echoes `honeyGradeMultiplier`, `capacityBound` and `buyerStanding` (`registry-apiary-harvest.ts:374-400`).

## Ledger / NAV settlement

Harvest books graded value into inventory and wages into `cash`; sale books cash from inventory at the same multiplied value. `honeyGradeCents` NAV adjustment uses `state.apiary[].honeyGrade` (`scoring.ts:379-385`). Caller harvest args corrupt both paths (HB-01). Contract fee dock distorts pollination revenue (HB-13).

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | Harvest and sale tools in closed schemas | source-verified |
| Reachable | Pass | Phase/withdrawal/cash/inventory gates with enabling tools | source-verified |
| Executed | Pass | Balanced postings on harvest and sale | source-verified |
| Effective | Partial | Grade multipliers correct; caller override possible (HB-01), fee dock (HB-13) | source-verified |
| Observable + recoverable | Pass | Withdrawal/blocked readouts and specific codes | source-verified |
| Settled + durable | Partial | Sale path itself is caller-arg-safe; harvest path is not | source-verified |
| Repeatable + economical | Pass | Hive value booked once; second seasons allowed | source-verified |

## Findings

HB-01 (High), HB-13 (High), HB-11 (Low). See `findings-and-fixes.md`.
