# Stage 7 - Profit and repeatability: settlement, NAV and the second cycle

**Persona:** swine / pork farmer
**Fixed evidence setup:** seed `42` · ruleset `realism_v1` · opening `standard` · horizon `365` days
**Runtime:** not re-probed. Evidence classes below.

## Evidence matrix

| # | Claim | Evidence class | Source |
| --- | --- | --- | --- |
| 7.1 | Every money movement is a balanced double-entry posting; an unbalanced entry is rejected. | source-verified | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `lat.md/finance.md:9-15` |
| 7.2 | Live sales post proceeds against removed herd book value through `livestockSaleBookValueEntries`; processing transfers removed livestock value and books the conversion gain/loss; product sales recognize the inventory margin. | source-verified | `src/farmbench/engine/livestock-value.ts#livestockSaleBookValueEntries`; `lat.md/livestock.md:19` |
| 7.3 | `computeNav` counts `cash`, `inventory` (including herd feed reserves), herd `valueCents`, `weanedHeadPremium`, structures, receivables and liabilities; `computeDetailedNav` reconciles the parts and the forced basis applies haircuts (livestock 0.85). | source-verified | `src/farmbench/engine/scoring.ts:765-839, 1040-1100, 1380-1390` |
| 7.4 | The terminal herd value authority rescales the opening herd value by head (cap 1.5×), health and condition (cap 1.2×) and returns it as a signed bucket on top of `valueCents`. | source-verified | `src/farmbench/engine/zone-observability.ts:319-362`; `src/farmbench/engine/scoring.ts:670-678` |
| 7.5 | The swine growth cap is 140 kg, so a bought herd reaches the NAV head cap (1.5×) only through births; a 1→11 herd is valued at 1.5× opening book, not at the 10 extra head's market worth. | source-verified | `src/farmbench/engine/livestock.ts:81-84`; `src/farmbench/engine/zone-observability.ts:335-357` |
| 7.6 | `net_income`/cash settlement is once-keyed: processor payments remove their scheduled item; sales post once per call; a replay of the same Night cannot double pay. | source-verified | `src/farmbench/engine/market-system.ts:1124-1173`; `lat.md/finance.md:87-108` |
| 7.7 | A second cycle is reachable: the sow herd survives a farrowing (dam stays), and a second breeding is possible after the 160-day farrowing interval; the 114-day gestation fits inside a 365-day run only for one farrow per sow unless a bred purchase seeds `daysBred`. | source-verified (arithmetic) | `src/farmbench/engine/livestock-breeding.ts:43`; `src/farmbench/engine/livestock-growth.ts:434-439`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:1917-1941` |
| 7.8 | Rejection paths are non-destructive: buy caps, sale gates, processor capacity and withdrawal all return before cash/head removal. | source-verified | stage-2/stage-6 matrices |
| 7.9 | A farrowing in a housing at capacity throws from the Night invariant and is classified `HARNESS_ERROR`; the state is not committed, so the Night phase cannot be completed (see SW-01). | source-verified | `src/farmbench/engine/housing.ts:787-795`; `src/farmbench/engine/tick.ts:109-118`; `src/farmbench/tools/tool-codes.ts:1017-1031` |
| 7.10 | Herd average weight is not reset at birth, so processing or selling newborns realizes adult-weight value: 10 head × 140 kg ≈ 3,086 lb of pork at 75 c/lb ≈ 231,450 c, against a 30,000 c sow purchase. | source-verified (arithmetic) | `src/farmbench/engine/livestock-tick.ts:1829-1833`; `src/farmbench/tools/registry/animal-care.ts:1332-1359`; `src/farmbench/engine/animal-enterprises.ts:160-195` |
| 7.11 | Intended (correct) newborn economics: 10 piglets × 1.5 kg = 15 kg ≈ 33 lb ≈ 2,475 c at 75 c/lb, versus a sow herd's feed bill of roughly 69,000 c/year at 1 head × 2.5 kg/day × 365 × ~76 c/kg. | source-verified (arithmetic) | `src/farmbench/engine/livestock-growth.ts:74-85`; `src/farmbench/engine/livestock-tick.ts:1341-1342`; `src/farmbench/catalog/data/products/feed.json:20-83` |
| 7.12 | A purchased finisher costs 30,000 c and yields at most ~23,100 c on the live sale, ~23,150 c through process+sale, or ~17,130 c on a grade-A carcass delivery. | source-verified (arithmetic) | `src/farmbench/catalog/data/animals/animals.json:111-112`; `src/farmbench/engine/livestock-breeding.ts:113-137`; `src/farmbench/tools/registry/markets.ts:1696-1700` |

## Per-stage trace

- **Tool / schema:** no new tool; settlement is the Night finance composer plus scoring reads
  (`get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`).
- **Registration / availability:** scoring and Night passes are always installed; reports are
  `*` phase.
- **Handler / engine mutation:** `createFinanceSystem` Night order, ledger postings from sale
  and processing handlers, `scoreFarmRun`/`computeDetailedNav`.
- **Scheduler / Night caller:** `settleDueProcessing`, interest, covenants and the
  bankruptcy gate run in the Night tail.
- **Persisted state / invariants:** ledger, `finance.cashCents`, herd head/value, inventory
  lots, scheduled items; invariant ledger-cash equality and non-negative safe integers.
- **Observation / alert:** NAV breakdown, financial statements, `get_upcoming_obligations`,
  bankruptcy reason.
- **Ledger / NAV:** see rows 7.1-7.5; each swine-related cash leg posts once and the herd,
  feed reserve and pork inventory each enter NAV once.
- **Source symbols:** `computeNav` (`src/farmbench/engine/scoring.ts`), `settleDueProcessing`
  (`src/farmbench/engine/market-system.ts:1124`), `livestockNavValueCents`
  (`src/farmbench/engine/zone-observability.ts:321`).
- **Evidence class:** source-verified; arithmetic is source-derived, not a runtime result.

## Stage result

**Technical support:** a 365-day swine attempt is structurally supported end to end
(buy → care → breed → process/sell → settle), with one hard crash path (SW-01) and one dead
collect route (SW-03).

**Economic result:** **not viable on correct mechanics, and highly profitable only through a
valuation defect.** Buying finishers loses money by construction (7.12). Breeding is the only
positive branch, and its profitability rests on newborn head being priced at the adult herd
average (7.10, SW-02). With a correct newborn weight the same litter is worth ~2,475 c against
a ~69,000 c/year sow feed bill (7.11). No runtime evidence was gathered, so neither
profitability claim is a measured result - both are source-derived arithmetic on the fixed
setup.

**Repeatability:** one farrow per sow per year is the natural cadence; the second cycle is
reachable but the farrowing-interval guard can be bypassed through the manual parturition
action (SW-09), and the herd head can grow without a cap until the housing invariant breaks
(SW-01).
