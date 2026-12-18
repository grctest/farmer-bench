# Stage 3 — Training system and crop load

**Result: fully functional.** Evidence: **source-verified** (no runtime probe). Persona: seed `1`, ruleset `realism_v1`, canonical opening, 365-day horizon (declared only).

## Complete trace

- **Public tool / action / schema.** `thin_perennial_fruit`, order 146.8, domain `field_work`, phase `M/A/E` (`tools/registry/perennial-blocks.ts:297–357`). Closed schema: `fieldId`/`field_id`, `cropLoadPct: number`, `dry_run`, with required `fieldId` and `cropLoadPct`. `REQUIRED_TOOL_ARGS.thin_perennial_fruit = [['fieldId','field_id'],['cropLoadPct']]` (registry.ts:593). Training system is set at establishment (`establish_perennial_block`), not by a separate tool.
- **Registration / availability.** One entry, no `available`/`prerequisite` gate; owner-hour gate 2 h (31–33, 42–64).
- **Factors.** `TRAINING_SYSTEMS = ['open_center','vertical_shoot','pergola','spur_pruned']` (234–239); `TRAINING_SYSTEM_FACTORS` (242–252): open_center 1/1, vertical_shoot 1.08/1.05, pergola 1.15/1.18, spur_pruned 0.96/0.92 (yield/cost). `isTrainingSystem` (269–271) admits exactly these.
- **Handler → engine.** `thinFruit` (`perennial-blocks.ts:566–609`): finite `cropLoadPct` in [0,100] only (579–581); day must be inside 90–150 for strawberry via `inWindow` (582–584, 354–357); once per year via `block.lastThinYearIndex === clock.yearIndex` (585–587); cash ≥ `max(1, round(acres × thinCostCentsPerAcre))` (588–594); on success `applyBlockWork` patches `{lastThinYearIndex, lastThinDay, cropLoadPct: Math.round(cropLoadPct)}` and posts one `labor` debit / `cash` credit (612–645).
- **Overload cannot be bypassed.** `perennialBlockFactor` (1484–1487): when `load > targetCropLoadPct` (75 for strawberry), `factor *= 1 - min(0.25, (load - 75) × 0.005)`. The persisted rounded load is what `harvestBlock` reads (1004–1006), so a caller-set load cannot evade the penalty; the only way to avoid it is to keep load ≤ target.
- **Both effects reach settlement.** Yield factor multiplies harvested quantity (`harvestBlock` 1005–1015), cost factor multiplies establishment cost (`perennialBlockValueCents` 285–291) and is disclosed by `get_perennial_profiles` (596–602) and `get_perennial_status` (636–657).
- **Observation.** Tool result echoes `careWindowData(state, fieldId, 'thin')` (109–134): `expectedWindow {90,150}`, `windowOpen`, `nextOpenDay`; alert `perennial:thin:<fieldId>` (1648+, 1702–1717).

## Evidence matrix

| Gate | Verdict | Source evidence |
|---|---|---|
| Exposed | ✓ | One `thin_perennial_fruit` registration; training systems exposed by `get_perennial_profiles`. |
| Reachable | ✓ | Only cash, an established block, in-window day, and 2 owner hours required. |
| Executed | ✓ | `thinFruit` → `applyBlockWork`; dispatcher validates numeric `cropLoadPct`. |
| Effective | ✓ | Load persists and changes harvest quality/grade; training factors change yield and establishment cost. |
| Observable / recoverable | ✓ | `careWindowData` + `VALIDATION_ERROR`/`PRECONDITION_FAILED`/`INSUFFICIENT_FUNDS`/`OWNER_HOURS_EXCEEDED`. |
| Settled / durable | ✓ | One balanced ledger posting; `lastThinYearIndex` persists across ticks and the year boundary. |
| Repeatable / economical | ✓ | Second thin in the same year refused; next-year thin allowed at a fresh window. |

**Note on the prompt wording.** "inside 90–150" is the **thinning day window** from `PERENNIAL_PROFILES.strawberry`, not a crop-load range; `cropLoadPct` itself is validated finite 0–100 (579–581). The implementation matches the profile.
