# Stage 4 — Dormant pruning and annual work

**Result: fully functional. Gates:** Exposed ✓ · Reachable ✓ · Executed ✓ ·
Effective ✓ · Observable ✓ · Settled/durable ✓ · Repeatable ✓.

**Evidence class:** source-verified throughout (no runtime probe).

## Evidence matrix

| Material claim | Source symbol / evidence | Class | Result |
|---|---|---|---|
| Tool exposed, aliases, capacity | `prune_perennial_block` order 146.7, phase `M/A/E`, `fieldId`/`field_id`, `dry_run`; `perennialCapacityGate(state, 'prune')` | source-verified | pass |
| Dormant window 355–65 enforced | `#pruneBlock` calls `inWindow(clock.day, 355, 65)`; `inWindow` handles wrap-around (`day >= start || day <= end`) | source-verified | pass |
| Once-per-season guard survives year boundary | `careSeasonStartYear(day, 355, 65, yearIndex)` and `lastPruneSeasonStartYear(block, profile)`; same season start year refuses `PRECONDITION_FAILED` | source-verified | pass |
| Paid once through `applyBlockWork` | cost `Math.max(1, round(acres × 26,000))`; `applyBlockWork` debits `labor`, credits `cash`, writes `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear` | source-verified | pass |
| Unpruned penalty is real at harvest | `perennialBlockFactor` applies `×0.85` when the block's last prune season differs from the current care season; `harvestBlock` consumes that factor to set quantity and grade | source-verified | pass |
| Frost injury has a priced recovery path | `#pruneBlock` clears `frostInjuryPct`/`lastFrostInjuryYearIndex` when a stamp exists; `perennialBlockFactor` otherwise applies the injury drag | source-verified | pass |

## Complete trace

- **Public tool / exact schema:** `prune_perennial_block`, domain `field_work`,
  action `prune_perennial_block`, phase `M/A/E`, closed hand-written schema with
  `fieldId`/`field_id` alternatives, `additionalProperties: false`, `dry_run`.
  `REQUIRED_TOOL_ARGS.prune_perennial_block = [['fieldId','field_id']]`.
- **Registration and availability:** single entry at order 146.7 in
  `perennialBlockToolEntries`; no `available`/`prerequisite`; provider-visible.
- **Handler:** invoke applies `perennialCapacityGate(state,'prune')`, calls
  `pruneBlock(state, fieldId, state.clock)`, and attaches
  `careWindowData(state, fieldId, 'prune')` to success and rejection; failures
  return the original state with the engine code.
- **Engine mutation:** `pruneBlock` validates field/block/profile, window,
  once-per-season, and cash; `applyBlockWork` posts one ledger pair and patches
  the block care stamps. A paid prune also clears a persisted winter-injury
  stamp (`perennial-blocks.ts:545-562`).
- **Scheduler / Night caller:** no work order is created (synchronous). Night
  weather stamping (`agronomy.ts:2082-2088`, `winterInjuryStampedField`) writes
  the injury the paid prune clears; `structure-wear-night.ts` is unrelated to
  care but wears the block's NAV structure (stage 9).
- **Persisted state and invariants:** `block.lastPruneYearIndex`,
  `lastPruneDay`, `lastPruneSeasonStartYear`, `frostInjuryPct`,
  `lastFrostInjuryYearIndex`, ledger and cash; invariants validate block
  identity/day/load/history (`invariants-extra.ts:530-546`).
- **Observation / alert:** `perennialBlockAlerts` emits
  `perennial:prune:<fieldId>` with `expectedWindow`, `nextOpenDay`,
  `nextOpenYearIndex`, and severity `high` when `late > 30`; `perennialBlockView`
  publishes `lastPruneYearIndex` and `nextTool`.
- **Ledger / NAV settlement:** one `labor`/`cash` posting per paid prune; no
  NAV change (care restores quality, it does not revalue the structure).
- **Exact source symbols:** `perennial-blocks.ts#pruneBlock`, `#inWindow`,
  `#careSeasonStartYear`, `#lastPruneSeasonStartYear`, `#applyBlockWork`,
  `#perennialBlockFactor`, `#blockWinterInjuryPctForCold`,
  `#winterInjuryStampedField`.

## Notes

No finding. The wrap-around guard treats day 355 of year N and day 10 of year
N+1 as the same dormancy season, so a second prune in that season is refused;
the stamp is persisted so the guard survives the year boundary. The `×0.85`
penalty is consumed in the same factor that determines harvest quantity and
grade, so it is not merely a notice.
