# Gate 9 — Settled and durable

Capital, fingerling/feed, care, disposal and sale post once and survive snapshots, replay and year rollover.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `build_fish_pond`, `stock_fish_pond`, `manage_fish_pond`, `harvest_fish_pond`, `sell_fish` are all public; each returns the full mutated state. | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` |
| Registration/availability predicate | Duplicate guards: `POND_LIMIT_REACHED`, `FIELD_ALREADY_PONDED`, `ALREADY_STOCKED`, `WORK_ORDER_REQUIRED`, `WORK_ORDER_NOT_ACTIVE`, `POND_NOT_STOCKED` prevent duplicate build/stock/harvest. | `src/farmbench/engine/animal-enterprises.ts#buildFishPond`, `#stockFishPond`, `#harvestFishPond` |
| Handler | Handlers post through one ledger helper and recompute `finance.cashCents = accountBalanceCents(ledger, 'cash')`; no parallel cash store. | Posting call sites in `src/farmbench/engine/animal-enterprises.ts`; `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents` |
| Engine mutation | Build: `equipment` debit / `cash` credit `acres * 400000`; stocking: `livestock` debit / `cash` credit `fingerlings * (200+100)`; care: `feed` debit / `cash` credit `500`; Night: `losses` debit / `cash` credit `deaths * 5`; sale: `cash` debit / `livestock_sales` credit revenue. | `src/farmbench/engine/animal-enterprises.ts#buildFishPond`, `#stockFishPond`, `#careForFishPond`, `#advanceAquacultureNight`, `#sellFish` |
| Scheduler/Night caller | Disposal is posted once per Night only when `mortalityDisposalCents > 0`; the tick is a pure per-day map, so replay of the same seed/clock reproduces the same posting. | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` lines 563-577; `src/farmbench/engine/systems.ts#createAquacultureSystem` |
| Persisted state | Ledger append-only; structure `resaleValueCents = capitalCents` retained after harvest; lot `valueCents` retained until sale; no ledger entry is deleted on rollover. | `src/farmbench/engine/animal-enterprises.ts#buildFishPond` lines 682-692, `#harvestFishPond` lines 904-911 |
| Observation/alert | Postings view in observation exposes ledger effects; no notice duplicates a posting as cash. | `src/farmbench/engine/observe-views.ts` (postings view) |
| Recovery action | Care cost posts on every call; history is preserved because `healthPct` is capped and lost `fingerlings` are not restored. | `src/farmbench/engine/animal-enterprises.ts#careForFishPond` |
| Buyer/disposal gate | Sale removes only the consumed lot quantity (`inventory.splice` or reduced `quantity`/`valueCents`), so a duplicate sale cannot double-remove the same units. | `src/farmbench/engine/animal-enterprises.ts#sellFish` lines 1025-1062 |
| Ledger/NAV settlement | `computeNav` re-prices lots (`lot.valueCents`), machinery, structures and environmental write-downs; `forcedLiquidationNav` and `scoreFarmRun` reuse the same state. | `src/farmbench/engine/scoring.ts#computeNav` lines 541-549, `#forcedLiquidationNav` line 950, `#scoreFarmRun` line 999 |

Most duplicate paths are guarded. Two durability caveats remain:

- **MISSING — care idempotency.** A retried `manage_fish_pond` posts another 500 cents and another `+10` health; there is no per-pond/day stamp (finding F-07).
- **MISSING — a fish-lot-specific NAV write-down for grade C or disease/residue.** Fish lots contribute `valueCents` to NAV; there is no fish-specific environmental quality bucket analogous to `honeyGradeCents` in `environmentalQualityBreakdown`.

Verdict: Partially functional
Evidence class: source-verified
