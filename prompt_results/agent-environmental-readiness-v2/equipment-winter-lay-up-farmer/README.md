# Equipment winter-lay-up farmer — agentic readiness audit (v2)

## Verdict

**Lay-up is real, not notice-only, but it is opt-in and shed-gated and the evidence lane is a proxy.** `lay_up_machine` posts 8,500 cents, stamps `laidUp` with a through-year, emits `MACHINE_LAID_UP`, and the Night cold-exposure pass skips covered machines. Machines left out lose condition/resale nightly (up to six nights/year). Gaps: the cited `applyMachineLayUp` is a private Night helper (the public tool has a parallel implementation), unused tool args are accepted, and the committed profit lens never stores a machine.

Method: docs first (root `README.md`, non-test `lat.md/`), then direct source reads. No runtime probe was run for this lens; all claims are **source-verified**. No live provider was invoked; nothing outside this folder was modified.

## Lens

Winter lay-up of idle equipment only: does fogging/fuelling/storing before freeze protect value at a real cost, or is it a notice? Out of scope: crops, livestock, marketing.

## Key design docs

- `lat.md/machinery-labor.md#Acquisition and auctions` — lay-up seam and `MACHINE_LAY_UP_NOTICE`.
- `lat.md/season-workflows.md` — freezing-season timeline and 365-day horizon.
- `lat.md/cli-and-operations.md` — machinery status reporting.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — machinery group and fallback schemas.

## Key source symbols (verified present)

- `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` (`:1455`, 8,500), `#MACHINE_LAY_UP_NOTICE` (`:1458`, `MACHINE_LAID_UP`), `#applyMachineLayUp` (`:1541`, **module-private**), `#layUpCoverActive` (`:1507`), `#coveredShedForNightLayUp` (`:1526`), `#applyMachineColdExposure` (`:1647`).
- `src/farmbench/engine/machinery.ts#isFreezingSeason` (`:1248`), `#daysUntilFreezingSeason` (`:1256`), `#sprayerWaterFreezeRisk` (`:1322`), `#machineColdExposureLossPct` (`:1331`).
- `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (`:1114`, order 72.8, phase `M/A/E`; direct cost/stamp `:1228-1289`; `coveredShedForLayUp` `:1085`).
- `src/farmbench/engine/infrastructure-assets.ts#SHED_SQ_FT_PER_IMPLEMENT` (`:121`, 200); opening `machine_shed` in `src/farmbench/engine/scenario.ts:93-99` (3,000 sq ft, condition 70).
- `src/farmbench/engine/observe.ts#buildObservation` publishes `laidUp`, `layUpStructureId`, `freezing` (`:1942-1954`); `observe-alerts.ts:2227` maps `MACHINE_COLD_EXPOSURE` to `lay_up_machine`.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts#machineLens` (`:457`), lens entry (`:947-953`).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Deadline](stage-2-deadline.md)
3. [Lay-up action](stage-3-lay-up-action.md)
4. [Enforcement](stage-4-enforcement.md)
5. [Cold exposure](stage-5-cold-exposure.md)
6. [Cost and NAV](stage-6-cost-and-nav.md)
7. [Profit](stage-7-profit.md)

## What works

- `lay_up_machine` is registered, phase-gated, schema-backed and reachably costs/protects a machine; the open shed is 3,000 sq ft (15 implements at 200 sq ft each).
- `MACHINE_LAID_UP` notice carries the cost; `get_machinery_status`/`get_observation` expose laid-up state.
- Unstored machines lose condition and resale on freezing nights; lay-up suppresses that loss, including for sprayers (drained/segregated seam).

## What is broken / missing

- **Medium:** `applyMachineLayUp` (the symbol the prompt cites) is private and only used by the Night pass; the standard public action is a duplicate implementation inside the tool handler (`machinery-logistics.ts:1215-1289`). Two copies of cost/stamp logic can drift.
- **Medium:** tool accepts `daysUntilFreeze` and `fuelLitres` but ignores them; the handler derives the deadline only in dry-run preview (`machinery-logistics.ts:1223`).
- **High:** profit lens is a 1-day condition proxy (`lifecycle-drivers-environmental.ts:947-953`).

Full ranking and fixes: [findings-and-fixes.md](findings-and-fixes.md).
