# Stage 4 — Dormant pruning and annual work

**Verdict: fully functional.** Evidence class: `source-verified`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `prune_perennial_block`, order 146.7, domain `field_work`, phase `M/A/E`, closed field-id schema (`tools/registry/perennial-blocks.ts:239–295`). |
| Reachable | Pass | Requires an established block, an in-window day and cash; all are disclosed by status/alerts. |
| Executed | Pass | `#pruneBlock` enforces wrap window 350–60 and once-per-care-season guard, then `#applyBlockWork` posts once. |
| Effective | Pass | Persists prune stamps, clears winter injury, and an unpruned block actually takes the ×0.85 factor at harvest. |
| Observable | Pass | Tool result carries `expectedWindow`, `windowOpen`, `nextOpenDay`; alerts name `prune_perennial_block`. |
| Settled | Pass | One `labor`/`cash` posting for `acres × pruneCostCentsPerAcre` (peach 22,000¢/ac). |
| Repeatable | Pass | `lastPruneSeasonStartYear` makes day 355 and next-year day 10 the same season; next season works. |

## Complete trace

- **Tool / schema:** `prune_perennial_block` accepts `fieldId`/`field_id` and `dry_run`;
  required alternative `['fieldId','field_id']` in both the hand-written schema and
  `REQUIRED_TOOL_ARGS` (`tools/registry.ts:594`).
- **Handler:** `invoke` (271–293) applies the owner-hour gate (2 h), calls `pruneBlock`,
  and merges `careWindowData(state, fieldId, 'prune')`.
- **Engine:** `pruneBlock` (`engine/perennial-blocks.ts:512–563`):
  - `inWindow(day, 350, 60)` uses the wrap-around predicate (355–357): day ≥ 350 or ≤ 60.
  - `careSeasonStartYear` (366–374) assigns the season identity; a prune on day 355 and
    one on next-year day 10 share a season. `lastPruneSeasonStartYear` (377–395) tolerates
    legacy `lastPruneYearIndex`/`lastPruneDay` records.
  - A matching stored season → `PRECONDITION_FAILED` (533–535).
  - Cost `max(1, round(acres × pruneCostCentsPerAcre))`; cash check (536–542).
  - `applyBlockWork` writes `lastPruneYearIndex`, `lastPruneDay`,
    `lastPruneSeasonStartYear`, and clears `frostInjuryPct`/`lastFrostInjuryYearIndex`
    when a stamp exists (545–562).
  - `applyBlockWork` (612–645) posts debit `labor` / credit `cash`, derives cash from
    ledger, returns new state. Failure paths return before mutation.
- **Harvest consequence:** `perennialBlockFactor` (1477–1483) multiplies by `0.85` when
  `lastPruneSeasonStartYear(block, profile) !== careSeasonStartYear(...)`. The factor is
  consumed by `harvestBlock` (1004–1016), so the penalty changes fruit quantity and grade,
  not merely a notice.
- **Scheduler/Night:** no work order; winter-injury stamping runs in the agronomy Night
  pass via `winterInjuryStampedField` (`agronomy.ts:1368–1375`, 2082–2088).
- **Observation / alerts:** `perennialBlockAlerts` emits `perennial:prune:<fieldId>`
  with `severity: late > 30 ? 'high' : 'medium'`, `expectedWindow`, `nextOpenDay` and
  `enablingTool: 'prune_perennial_block'` (1678–1701); wired into observation at
  `observe-views.ts:5049`.
- **Invariants:** block shape and stamps persist on `field.perennialBlock`.
- **Evidence class:** source-verified. No runtime probe of a cross-year prune call.
