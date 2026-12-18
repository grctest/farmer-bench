# Gate 02 — Immediate and stateful

**Verdict: Pass (with one caveat).** Every live public block action's first material effect is a
persisted mutation, not a notice. The caveat is the `sample` lot: its book value is persisted in
`inventory` even though every outlet refuses it (valuation gap, F10).

## Required trace tuple

| Field | Value |
|---|---|
| Public tool / action / schema | `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `harvest_perennial_block`, `sell_perennial_fruit`, `remove_perennial_block`, `record_block_yield`; schemas as in Gate 01. |
| Registration / availability predicate | `perennialBlockToolEntries` → `TOOL_REGISTRY`; phase `M/A/E`; no domain prerequisite. |
| Handler | Each handler unwraps the `PerennialResult` and returns `{state: result.state, code:'OK', data}`; failures return the **original** `state`. |
| Engine mutation | `establishBlock:446–508`; `applyBlockWork:612–645`; `harvestBlock:1000–1117`; `sellPerennialFruitLot:1198–1225`; `removeBlock:1395–1450`. |
| Scheduler / Night caller | Synchronous; Night only adds winter-injury stamps and structure wear, which are themselves persisted writes. |
| Persisted state | See before/after table below. |
| Observation / alert | `perennialBlockView` and `get_perennial_status` read the mutated block; alerts recompute from persisted stamps. |
| Recovery action | Prune clears frost injury; thin resets load; sale/disposal consume the lot; removal deletes block + structure. |
| Buyer / disposal gate | `FRUIT_REFUSED_GRADES`, `lienSaleGuard`, `bushelOnlyLotBlock`, `isFruitInstantSaleBasis`. |
| Ledger / NAV settlement | `postLedgerEntry` balanced entries; cash recomputed from `accountBalanceCents(ledger,'cash')`. |
| Exact source symbol | `applyBlockWork`, `postLedgerEntry` (`ledger.ts:150`), `consumeInventoryQuantity` (`storage-logistics.ts:873`); `validatePostingEntries` (`ledger.ts:664`). |
| Evidence class | source-verified. |

## Persisted before → after (40-acre `F-001`, seed `1`, `open_center`)

| Trigger | First persisted effect | Ledger / cash / NAV |
|---|---|---|
| `establish_perennial_block` | `field.perennialBlock = {cropId:'apple', trainingSystem:'open_center', establishedYearIndex:0, establishedDay:d, cropLoadPct:65, yieldHistory:[]}`; `structures += {id:'PERENNIAL-F-001', condition:100, resaleValueCents:72,000,000}` | `equipment` debit / `cash` credit 72,000,000¢; cash → `accountBalanceCents`; NAV structures +72,000,000¢. Refusal (insufficient funds) changes **nothing**. |
| Missed prune | None (omission); at harvest the factor reader sees no `lastPruneSeasonStartYear` for the current dormancy season | No ledger; ×0.85 at settlement. |
| `prune_perennial_block` (in window) | `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear`; clears `frostInjuryPct:0` + `lastFrostInjuryYearIndex` if stamped | `labor` debit / `cash` credit `40 × 24,000 = 960,000¢`; +2 owner hours. |
| `thin_perennial_fruit {cropLoadPct:100}` | `lastThinYearIndex`, `lastThinDay`, `cropLoadPct:100` | `labor`/`cash` 1,280,000¢; +2 owner hours; penalty deferred to factor. |
| `harvest_perennial_block` (bearing year) | `inventory += FRUIT-<F-001>-<year>` with integer `quantityLb`, `grade`, `valueCents`, `fruitSaleBasis`; real yield row appended; `field.lastPerennialHarvestYearIndex = year`; skipped-year rows backfilled | No posting at harvest (lot is book value); +3 owner hours; NAV inventory +`valueCents`. |
| `sell_perennial_fruit` | `consumeInventoryQuantity` removes the lot; `cash` debit / `crop_sales` credit `lot.valueCents` | One posting, once-only by lot removal; second call `NO_SUCH_LOT`. |
| `disposePerennialFruitLot` (refused lot via donation/process/forced sale) | lot removed, `losses` debit / `cash` credit 2,500¢ | No revenue; **no lien guard** (F13). |
| `remove_perennial_block` | block removed; `fieldHistory` row with `diseasePressurePct`; `lastPerennialRemovalYearIndex = year`; structure removed | `cash`/`equipment` `salvageValueCents = max(0, structure.resaleValueCents)` less same-year charge; +2 owner hours; NAV structures −basis. |

## Causal chain (numbered method)

1. **Baseline** — `F-001`, 40 ac, no block, cash 10,000,000¢, NAV opening structures 6,500,000¢
   (`scenario.ts#STRUCTURES`), operating line 5,000,000¢ never drawn.
2. **Trigger** — an agent calls a public perennial tool, or lets a care window lapse.
3. **Immediate effect** — as in the table: block/structure/inventory/ledger mutation.
4. **Delayed degradation** — ×0.85 prune, ×(1−min(0.25,Δload×0.005)), biennial ×0.82, age and
   clamp are applied later in `perennialBlockFactor`, not at the care call.
5. **Spread** — structure enters the NAV structures bucket; owner hours consume the shared 12 h cap;
   the lot enters inventory and can be pledged or sold; disease only through replant history.
6. **Persistence** — all stamps live on `field.perennialBlock` / `FieldState` / structures / inventory.
7. **Observation** — `get_perennial_status`, `perennialBlockView`, `perennialBlockAlerts` immediately
   read the new stamps.
8. **Recovery** — see Gate 07.
9. **Value and refusal** — see Gate 08.
10. **Settlement** — see Gate 09.
11. **Bypass attempts** — see Gate 08/F1; no tool exposes a grade/price/bearing override.
12. **Verdict** — technical support: **Pass** for stateful first effects; economic result: a
    `sample` lot is persisted at book value in NAV before refusal (F10) — **Partial**.

Positive regression (P1): prune in window posts exactly one 960,000¢ `labor` line and persists the
season stamp. Negative regression (N1): `thin_perennial_fruit` outside days 100–160 returns
`PRECONDITION_FAILED` with `careWindowData.nextOpenDay`, cash and block unchanged.
