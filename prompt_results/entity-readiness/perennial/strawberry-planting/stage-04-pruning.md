# Stage 4 — Dormant pruning and annual work

**Result: fully functional.** Evidence: **source-verified** (no runtime probe). Persona: seed `1`, ruleset `realism_v1`, canonical opening, 365-day horizon (declared only).

## Complete trace

- **Public tool / action / schema.** `prune_perennial_block`, order 146.7, domain `field_work`, phase `M/A/E` (`tools/registry/perennial-blocks.ts:240–295`). Closed schema `fieldId`/`field_id` + `dry_run`; `REQUIRED_TOOL_ARGS.prune_perennial_block = [['fieldId','field_id']]` (registry.ts:594). Owner-hour gate 2 h (31–33).
- **Registration / availability.** Single entry, no state prerequisite beyond the handler checks; `careWindowData(state, fieldId, 'prune')` (109–134) echoes `{startDay:340, endDay:60}`, `windowOpen`, `nextOpenDay` on success and refusal.
- **Handler → engine.** `pruneBlock` (`perennial-blocks.ts:512–563`): unknown field/block/profile → `UNKNOWN_FIELD`/`NO_PERENNIAL_BLOCK`/`UNKNOWN_PRODUCT`; `inWindow(clock.day, 340, 60)` with wrap-around (354–357, 524–526); once-per-season guard via `careSeasonStartYear` (366–374) and `lastPruneSeasonStartYear(block, profile)` (377–395, 533–535), persisted as `lastPruneSeasonStartYear` so a day-355 prune and a day-10 prune are the same care season; cash ≥ `max(1, round(acres × 12_000))` (536–542); success patches `{lastPruneYearIndex, lastPruneDay, lastPruneSeasonStartYear}` and clears a persisted frost-injury stamp (545–562), then `applyBlockWork` posts one `labor` debit / `cash` credit (612–645).
- **Unpruned penalty is effective.** `perennialBlockFactor` computes `pruneSeason` with the same `careSeasonStartYear` and multiplies `factor *= 0.85` when the last paid prune season does not match (1477–1483). `harvestBlock` consumes that factor in quantity and grade (1004–1024), so an unpruned block suffers a real production haircut, not only a notice. Clearing frost injury on paid prune restores bearing (`perennial-blocks.ts:543–559`, `perennialBlockFactor` 1490–1493).
- **Persistence / invariants.** `lastPruneSeasonStartYear` is a declared seam (field-state module augmentation 62–70), survives the year boundary, and is read by `perennialBlockView.nextTool` (1582–1595) and `perennialBlockAlerts` (1678–1701).
- **Observation.** Alert `perennial:prune:<fieldId>` with severity `late > 30 ? high : medium`, `expectedWindow {340,60}`, `nextOpenDay`/`nextOpenYearIndex`, `enablingTool: 'prune_perennial_block'` (1691–1700); wired into `buildObservation` via `observe-views.ts:5049`.

## Evidence matrix

| Gate | Verdict | Source evidence |
|---|---|---|
| Exposed | ✓ | Single registration, correct phase/domain, closed schema with required field alias. |
| Reachable | ✓ | Only an established block, in-window day, cash and 2 owner hours; no hidden state. |
| Executed | ✓ | `pruneBlock` → `applyBlockWork`; dispatcher validates aliases before invoke. |
| Effective | ✓ | ×0.85 unpruned penalty reaches harvested quantity and grade; frost recovery is paid. |
| Observable / recoverable | ✓ | Specific codes + care-window disclosure + actionable alert with next tool. |
| Settled / durable | ✓ | One balanced posting; season identity persists across New Year. |
| Repeatable / economical | ✓ | Once per care season; next season reopens with `nextOpenDay`. |

**Guard-path evidence.** Out-of-window call returns `PRECONDITION_FAILED` without a ledger posting; repeated call in the same care season returns `PRECONDITION_FAILED`; insufficient cash returns `INSUFFICIENT_FUNDS`; over-cap returns `OWNER_HOURS_EXCEEDED` with `end_day` guidance. None mints a lot or cash.
