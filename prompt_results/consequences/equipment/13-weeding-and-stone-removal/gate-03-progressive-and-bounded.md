# Gate 3 - Progressive and bounded

Whether seedbank/escape, stone bruise risk, compaction, wear and debt worsen
under explicit clamps and integer settlement.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `start_work_order`/`activate_work_order` for `weed`/`stone_pick`; `scout_field`; `get_field_status`; `repair_machine`; `sell_machine`. |
| Registration/availability predicate | Machinery domain at opening; weed activation additionally requires seedbank >= `MIN_WEED_SEEDBANK_FOR_PASS` (0.1) and stage not `large`. |
| Handler | `registry-work-orders.ts`, `scheduler.ts`, `machinery.ts#machineryToolEntries`. |
| Engine mutation | Night `soil.ts#advanceWeedSeedbank` (+0.06/day escaped, +0.01/day otherwise, -0.05/day cover, -0.18 control event); weed/stone passes; harvest `stoneBruiseDockagePct`/`stoneDamageProbability`/`soilGradingQualityFactor`; `machinery.ts#applyMachineWear`. |
| Scheduler/Night caller | `agronomy.ts#createAgronomySystem` (nightly seedbank), `scheduler/index.ts#createSchedulerSystem`, `machinery-system.ts#createMachinerySystem`. |
| Persisted state | `weedSeedbank`, `stoneLoad`, `compaction`, `deepCompaction`, implement `condition`/`engineHours`, `weedResistance`. |
| Observation/alert | `weedManagementAlerts` (medium/high at stage medium/large; one-season projection labelled `forecast: true`, `projectionSeasons: 1`); field status stone ceiling and after-pick risk. |
| Recovery action | Re-pass, spray, deep till, repair, replacement. |
| Buyer/disposal gate | Harvest lot dockage/grade; NAV soil-quality bucket. |
| Ledger/NAV settlement | Integer cents through the ledger; `computeNav` reads the same state. |
| Exact source symbol | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`; `src/farmbench/engine/soil-grading.ts#stoneDamageProbability`; `src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter`. |
| Evidence class | source-verified |

**Verdict: PASS (bounded), with one monotonic-growth caveat.**

Published clamps:

- `weedSeedbank`, `herbicideCarryover`, `weedResistance.factor` are clamped to
  0..1 (`mechanicalSeedbankAfter`, `resistanceStampAfterPass`,
  `crossFieldResistanceUplift` cap 0.3, `assertFieldChemicalState` for the first
  two).
- `stoneLoad` is an integer 0..3 (`initialStoneLoadForTexture`,
  `assertFieldMachineState` bounds it in `invariants-foundation.ts`);
  `stoneBruiseDockagePct = load * 0.04` (max 0.12);
  `stoneDamageProbability = min(0.3, load * 0.1)`.
- Compaction is clamped 0..1 in every writer (`crop-operations.ts` stone and
  mulch, `compactionAfterPass` + `compactionYieldFactor` floor 0.75).
- Machine wear per pass is capped at 5 condition points (`applyMachineWear`).

Progressive evidence: with a standing crop and no weed pass, the nightly
escape increment is 0.06/day, so the seedbank crosses the 0.25 medium band in
about two days and reaches 1 within a season. A failed/rejected weed pass
*raises* the seedbank (`seedbank*1.05 + 0.02`). Compaction raises `stoneLoad`
and wet-pass write-downs, and `soilGradingQualityFactor` floors at 0.5 while
`stoneQualityFactor` floors at 0.7.

Caveat: stone load has no natural regeneration writer - it only falls through
picking (whole-field or final zone) and is seeded at opening or land purchase.
So "worsening" stone pressure is persistence plus compaction/harvest damage,
not an increasing load. Seedbank growth is the genuinely progressive state.
