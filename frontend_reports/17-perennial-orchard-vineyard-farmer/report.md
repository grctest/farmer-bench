# The perennial orchard / vineyard farmer (long-horizon boundary test)

## Verdict

Playable with manual fallback - every block tool exists in the session surface, but Guided Farm has no block action or block entity, and the core bearing ages can put first harvest beyond the scored horizon.

## Player loop

Read the perennial profiles and their payback disclosures, establish a priced block with a training system, prune and thin inside the published windows, record or harvest yield once the block bears, sell the fruit lot, and optionally remove the block to recover salvage. The boundary test is explicit: a young block may not bear inside 365 days, so the player must decide whether to commit capital for NAV or a later year rather than a harvest this season.

## Required actions

- Orientation: `get_perennial_profiles`, `get_perennial_status`, `get_field_status`, `get_observation`
- Establishment: `establish_perennial_block`
- Annual care: `prune_perennial_block`, `thin_perennial_fruit`
- Yield path: `record_block_yield`, `harvest_perennial_block`
- Monetization: `sell_perennial_fruit`
- Exit: `remove_perennial_block`
- Boundary/settlement: `get_nav_breakdown`, `get_inventory`

## UX coverage

| Action | Guided Farm | Manual | AI | Gap |
| --- | --- | --- | --- | --- |
| Field status | Yes | Yes | Agent can call | Shows annual crop state, not block state |
| Perennial profiles / payback | No | Yes | Agent can call | No pre-commitment disclosure card |
| Block status | No | Yes | Agent can call | No block tile, age or bearing display |
| Establish block | No | Yes; field picker works | Agent can call | No Guided establishment flow or cost preview |
| Prune block | No | Yes; block id typed | Agent can call | No care-window calendar |
| Thin fruit | No | Yes | Agent can call | No crop-load or window display |
| Record yield | No | Yes | Agent can call | Advisory history is invisible |
| Harvest block | No | Yes | Agent can call | Harvest is Manual only |
| Sell perennial fruit | No | Yes; lot id typed | Agent can call | No fruit lot card |
| Remove block / salvage | No | Yes | Agent can call | No exit preview of salvage vs NAV |
| Years-to-bearing warning | No | Only inside profile output | Agent can call | No horizon warning in the UI |

## Critical gaps

- No block entity. `TurnContext` does not carry `perennialBlocks`, so neither the farm board nor either action dialog can select a block; ids must be copied from raw output.
- No pre-commitment disclosure. `establish_perennial_block` spends real capital, but `yearsToBearing`, training factors and `paybackBeyondHorizon` are only visible inside the raw `get_perennial_profiles` response. Nothing warns that the 365-day run may end before first harvest.
- No care calendar. Prune and thin have wrap-around windows and once-per-year gates; there is no reminder, overdue alert or next-open-year display.
- No block history. Annual yield records, bounded history and duplicate-year rejection are invisible.
- No monetization surface. The fruit lot, grade and lien-gated sale are raw form fields; Guided's generic harvest/sell actions do not target blocks.
- No exit preview showing salvage cash, ledger basis and residual NAV before `remove_perennial_block`.
- The AI cockpit cannot be pointed at an orchard-only opening or persona.

## Recommended UX

- Perennial catalog browser at establishment time: profile, cost, training-system factor, years-to-bearing, expected payback, and a clear "will not bear before this run ends" warning.
- Block tile on the farm board and a selected-block panel: age, years to bearing, care windows, crop load, yield history and NAV.
- Care calendar card with prune/thin due dates, once-per-year stamps and next-open-year hints.
- Harvest/sale panel showing the fruit lot, grade and net proceeds.
- Exit preview with salvage, remaining liabilities and NAV delta.
- Let the player choose a longer horizon at session creation (it is already a form field) and explain the trade-off next to it.

## Priority

P1: block entity in context plus establish/status flow. P2: pre-commitment payback warning and care calendar. P3: harvest/sale panel and exit preview.

## Acceptance script

1. Open `/game`, start a farm, and open `get_perennial_profiles` from Manual.
2. Note years-to-bearing and payback warnings; confirm the UI shows them before spending.
3. Establish a block on a field with `establish_perennial_block`.
4. Look for the block on the farm board; record its absence, then read `get_perennial_status`.
5. Prune and thin in the published windows; confirm the once-per-year gate rejects a replay.
6. Try `record_block_yield` and `harvest_perennial_block` before bearing; confirm the juvenile rejection.
7. Remove the block; compare salvage cash and NAV before/after.
8. Re-establish and repeat; confirm no duplicate block ids or residual NAV.

## Core dependencies (out of scope)

- Bearing ages (apple 4, grape/peach 3, cherry 5 years) push first harvest past the 365-day scored horizon for young blocks - known F17-01 (High). This is a deliberate long-payback boundary to report, not a reason to change the scoring horizon.
- There is no orchard/perennial opening preset; the standard opening is the only starting farm.
