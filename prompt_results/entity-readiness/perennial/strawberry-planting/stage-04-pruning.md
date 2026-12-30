# Stage 4 — Dormant pruning and annual work

## Scope

Verify `pruneBlock` enforces the dormant window 340–60 and the once-per-season
`lastPruneSeasonStartYear` guard, charges `acres × pruneCostCentsPerAcre`
through `applyBlockWork`, and that an unpruned block actually suffers the
`perennialBlockFactor × 0.85` penalty at harvest rather than only emitting a
notice.

## Design intent (docs)

`lat.md/crops.md` L146–148: `pruneBlock` is windowed, annual and paid;
`perennialBlockFactor` applies pruning effects to quality. Strawberry dormant
window is 340–60 (wrap).

## Trace

- **Tool surface:** `prune_perennial_block` (order 146.7, phase `M/A/E`,
  domain `field_work`), registry `perennial-blocks.ts` L242–297.
- **Availability / schema:** no predicate; closed schema requires
  `fieldId`/`field_id`; `dry_run` accepted (registry L261–291).
- **Handler → engine:** calls `pruneBlock(state, fieldId, state.clock)`
  (`engine/perennial-blocks.ts` L511–563).
- **Window:** `inWindow(clock.day, profile.dormantStartDay,
  profile.dormantEndDay)` → wrap-around `day >= 340 || day <= 60` for
  strawberry (L354–356, L521–523). Outside → `PRECONDITION_FAILED`, with
  `careWindowData` disclosure (registry L150–192).
- **Once-per-season guard:** `careSeasonStartYear(day, 340, 60, yearIndex)`
  returns `yearIndex` for days 340–365 and `yearIndex − 1` for days 1–60;
  `lastPruneSeasonStartYear` (legacy-fallback to `lastPruneYearIndex`/`Day`)
  is compared and a repeat in the same dormant season returns
  `PRECONDITION_FAILED` (L365–394, L524–536).
- **Cost:** `costCents = max(1, round(acres × pruneCostCentsPerAcre))`
  (strawberry 12,000¢/acre → 480,000¢ on 40 acres, L537–540);
  `INSUFFICIENT_FUNDS` if cash < cost.
- **Posting / state:** `applyBlockWork` (L611–645) sets
  `lastPruneYearIndex`, `lastPruneDay`, `lastPruneSeasonStartYear` and clears
  `frostInjuryPct` (a priced recovery); debits `labor`, credits `cash` once.
- **Effective penalty:** `perennialBlockFactor` computes
  `pruneSeason = careSeasonStartYear(day, 340, 60, yearIndex)`; if
  `lastPruneSeasonStartYear(block, profile) !== pruneSeason`, multiplies the
  factor by 0.85 (L1476–1483). `harvestBlock` uses that factor for grade and
  quantity (L1003, L1017–1043).
- **Scheduler / Night:** pruning is a synchronous paid action (no work order);
  owner hours are charged via `perennialCapacityGate`/`chargePerennialHours`
  (registry L44–113). `winterInjuryStampedField` is the separate Night caller
  (`agronomy.ts` L1402), and a paid prune clears the injury stamp.
- **Persisted state / invariants:** persisted on `PerennialBlockState`;
  block validated in `invariants-extra.ts` L582–598.
- **Alert / observation:** `perennial:prune:<fieldId>` alert with
  `enablingTool: 'prune_perennial_block'`, severity high if `late > 30`
  (L1905–1925). `perennialBlockView` reports `pruneDue`, `pruneWindowOpen`,
  `pruneNextOpenDay`, `nextTool` (L1680–1730).

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Prune tool registered once, phase M/A/E | registry L244 | source-verified |
| Dormant wrap window 340–60 enforced | `perennial-blocks.ts` L521–523; `inWindow` L354–356 | source-verified |
| Once-per-season guard survives year boundary | L365–394, L524–536 | source-verified |
| Cost `acres × 12,000¢` via `applyBlockWork` | L537–540, L611–645 | source-verified |
| Ledger posts `labor`/`cash` once | L620–642 | source-verified |
| Unpruned ×0.85 reaches harvest | L1476–1483, L1003 | source-verified |
| Frost injury recovery on paid prune | L541–558 | source-verified |
| Alert id + enabling tool | L1905–1925 | source-verified |

## Gate checklist

- Exposed: PASS.
- Reachable: PASS in-window; out-of-window gives specific `PRECONDITION_FAILED`.
- Executed: PASS — persists prune stamp and ledger post.
- Effective: PASS — unpruned block lowers quality factor/grade at harvest.
- Observable: PASS — alert + view fields.
- Failure modes: repeated/out-of-window prune rejected without mutation.

## Outcome

**Functional** for pruning. No dedicated finding; F-04 (skipped thinning) is
the parallel care gap for thinning. Evidence class: `source-verified`. Runtime:
not re-probed.

