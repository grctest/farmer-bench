# Stage 6 — Inspection: waste-duty sampling, two Night authorities and the missing preview

**Stage verdict: Partial / not fully verifiable at runtime.** There is no read-only inspection preview on the public tool surface: `wasteInspectionOutcome` and `sampleWasteDutiesForInspection` are pure helpers called only from Night passes. Two live Night authorities disagree on dead stock and can post a second `WASTE_INSPECTION` notice/liability. This is DS-04, still open.

## Evidence matrix

| Claim | Label | Source |
|---|---|---|
| `WASTE_DUTY_KINDS` includes `dead_stock` priced at 22,000c; `WASTE_INSPECTION_SAMPLE_SIZE=3` | source-verified | `src/farmbench/engine/waste-system.ts:89-101,104,107-119` |
| `sampleWasteDutiesForInspection` seeds duty sampling on the `events` stream; `wasteInspectionOutcome` is pure and returns sampled/missed/liability/regulations | source-verified | `waste-system.ts#sampleWasteDutiesForInspection:884-907`, `#wasteInspectionOutcome:1079-1117` |
| Callers of those helpers: only `advanceWasteNightTick` and `advanceWasteInspectionNight` — no public tool previews inspection | source-verified | grep over `src/farmbench`: `waste-system.ts:710`, `automation.ts:495`; `operations.ts#get_waste_status:74-194` has no inspection preview |
| `advanceWasteNightTick` counts `_dispose` tasks (`disposes >= deaths.length`) with fixed midpoint severity and **includes `dead_stock`** in missed duties | source-verified | `waste-system.ts:679-755` (`:689-707`) |
| `advanceWasteInspectionNight` builds `missed` from `container_return`/`spill_cleanup` only and **never includes `dead_stock`** | source-verified | `src/farmbench/engine/automation.ts:452-542` (`:487-494`) |
| Both authorities post a `WASTE_INSPECTION` notice with the same base id; automation uses `uniqueNoticeId` and `payOrAccrue` with **no once-key** and no rider, so a second notice and full liability can post | source-verified | `automation.ts:503-521,525-540`; `ledger.ts#payOrAccrue:373-414`; `waste-system.ts:736-753` |
| Both Night callers are live: scheduler → `runNightAutomations` → automation pass; finance → `covenantsNight` → `advanceWasteNightTick` | source-verified | `scheduler/index.ts:2309`; `finance/lending-night.ts:168`; `automation.ts:558` |
| Both passes early-return when `extendedSystems.waste` is absent, and the canonical opening does not seed it | source-verified | `waste-system.ts:491-492`; `automation.ts:458-459`; `scenario.ts#buildStartingState` (no `waste` field) |

## Complete trace

- **Public tools/exact schemas.** `get_waste_status` (order 40, phase `*`) returns `due`, `collectionDay`, `collectionDaySource`, `nightSweep`, `lastCollectionDay/YearIndex` only. `collect_waste`, `record_spill`, `contain_spill` (orders 57+, phase `M/A/E`) create the waste seam. No `preview_waste_inspection` or equivalent exists.
- **Registration/availability.** `operationsToolEntries` (`operations.ts:70-`); all four are `TOOL_REGISTRY` entries.
- **Handler/engine mutation.** Tool-time: `collect_waste` posts `container_return` duty via `chargeWasteDuty` (`operations.ts:258`); `record_spill` appends a spill (`operations.ts:328-344`); `contain_spill` posts `spill_cleanup` duty (`operations.ts:390-402`). Night-time: the two authorities above post duties/notices/liabilities.
- **Scheduler/Night caller.** `runNightAutomations` → `advanceWasteInspectionNight` (automation slot 4); `createFinanceSystem` → `covenantsNight` → `advanceWasteNightTick` (finance slot 14). Canonical order puts scheduler first (`tick.ts:26-43`).
- **Persisted state/invariants.** `extendedSystems.waste.{lastCollectionDay,lastCollectionYearIndex,spills}`, `programsState.applications` stamps (`waste_inspection_duty:*`, `waste_liability_posted:*`, `waste_notice_fine:*`), `notices`; `assertWasteState` (`invariants-waste.ts:8-51`).
- **Observation/alert.** Two `WASTE_INSPECTION` notices can be emitted for one night (`uniqueNoticeId` suffixes the duplicate); the automation notice carries no `enablingTool`, the finance one names `get_waste_status`.
- **Ledger/NAV.** Automation: `payOrAccrue(...,'fines', outcome.liabilityCents)` with no once-key and no rider → full penalty repeats nightly while a spill is uncontained. Finance: capped accrual net of `pollutionRiderFor` and once-keyed per tick (`waste-system.ts:555-580`). Both debit `fines`, credit `cash`, re-derive `finance.cashCents` from ledger.
- **Exact symbols.** `waste-system.ts:487-798,884-907,1079-1117`; `automation.ts:452-542,558`; `lending-night.ts:168`; `scheduler/index.ts:2309`; `operations.ts:74-194,226-421`; `invariants-waste.ts:1-51`.

## Why this is DS-04 and not the resolved DS-01

DS-01 concerned both disposal tools writing the shared `dispose` duty — resolved. DS-04 is an inspection-authority split: the finance path treats stale dead stock as a missed `dead_stock` duty (22,000c once per due day) using a count-based disposal test and a fixed 24–72 h midpoint; the scheduler path ignores dead stock entirely and charges a full spill liability with no once-key. An agent can therefore be charged twice for the same spill and can never see a pre-sampled inspection outcome before committing to disposal.

## Residual finding

DS-04 (Medium) — see `findings-and-fixes.md` for the exact file/symbol fix and regression scenarios. Runtime posting was **not** re-probed; the duplicate-posting conclusion is source-derived from the live caller chain and the absence of an once-key/`pollutionRiderFor` at `automation.ts:506-521`.
