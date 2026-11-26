# Stage 11 — Failure modes and recovery

**Verdict:** Partially functional. Most guards return specific, non-destructive codes with enabling tools. The non-combine mount and repeat-repair cases are not guarded.

## Persona basis
Seed none executed (runtime not re-probed); `standard`; opening `standard`; 365-day horizon. Evidence: source-verified.

## Full trace

| Trace element | Source symbol / location | Evidence class |
|---|---|---|
| Public tool + exact schema | `configure_machine`, `harvest_field`, `activate_work_order`, `repair_machine`, `sell_machine`, `relist_machine_auction`, `protect_flood_assets` — schemas enumerated in stages 1–10 | source-verified |
| Registration / availability | all in `TOOL_REGISTRY` unique (`tools/registry.ts:432-441`); phase `M/A/E` | source-verified |
| Handler | rejection codes: `IMPLEMENT_INCOMPATIBLE` (`registry-work-order-harvest.ts:119,131`; `machine-capability.ts:159,189,209`); `FIELD_NOT_TRAFFICABLE` (`:85`); `COMBINE_SETUP_OUT_OF_BOUNDS` (`:199`); `FROST_RISK` (`:259`); `UNKNOWN_MACHINE`/`UNKNOWN_HEADER` (`machinery-repair.ts:46`; `machine-capability.ts:166`); `SALE_REQUIRES_LIEN_RELEASE`/`MACHINE_IN_USE` (`registry/machinery.ts:533,544`); `AUCTION_CLOSED`/`NEEDS_RELIST` (`machinery-auction.ts:135,143`); `ENABLING_TOOL` hints normalized (`observe-alerts.ts#noticeEnablingTool`) | source-verified |
| Engine mutation | no inventory/cash write on rejection paths; actions recover via `configure_machine` remount, `repair_machine`, `activate_work_order`, `relist_machine_auction`, `protect_flood_assets` | source-verified |
| Scheduler / Night caller | `machineCapabilityVerdict` shared by activation and auto-dispatch (`scheduler/index.ts:703,994`); `autoResumeDecision` (`scheduler/carry-over.ts`) | source-verified |
| Persisted state + invariants | `assertStateInvariants` (`invariants.ts`) enforces unique IDs, non-negative resale, active-order machine+operator binding (`:462`); grounded use blocked at capability gate (`machine-capability.ts:81-92`), not by invariant | source-verified |
| Observation / alert | alerts carry enabling tools (`observe-alerts.ts:1499` etc.); `lockedUntilPhase` for phase-lock rejections | source-verified |
| Ledger / NAV settlement | rejected orders leave cash/inventory unchanged (gates precede any post); repeat repair is the exception (F-07b) | source-verified |

## Evidence matrix

| Failure mode | Symbol / line | Class | Result |
|---|---|---|---|
| Wrong header on wrong crop | `headerCompatibilityForCrop` (`application-constraints.ts:1075-1094`); `IMPLEMENT_INCOMPATIBLE` + priced mismatch data (`machine-capability.ts:169-200`); recovery: remount correct header via `configure_machine` | source-verified | PASS rejection; FAIL for "real 18% loss" (F-05) |
| Header on a non-combine | no runtime check (`configure_machine:90-153`; `checkMachineConfigure:463-524`; activation `:803-883`); catalog-only guard (`equipment.ts:201-204`) | source-verified | **FAIL (F-04)** |
| Missed switch window | no header-specific window; switch is `plannedOnly` when unbound (`machinery-configure.ts:366-390,418-420`) | source-verified | **FAIL (F-02)** |
| Rock ingestion / breakdown | `rockIngestionOutcome` (`harvest.ts:343-354`), `applyHarvestDowntime` (`:356-374`), breakdown roll (`machinery-system.ts:204-248`), pause + enabling alert (`observe-alerts.ts:1499`) | source-verified | PASS |
| Storm-damaged lay-up | storm helper skips machines (`infrastructure-assets.ts:371-403`); cold skips no-fuel machines (`machinery-system.ts:1087`) | source-verified | **FAIL (F-08)** |
| Sale of already-sold header | `UNKNOWN_MACHINE` (`registry/machinery.ts:523-525`), `AUCTION_CLOSED` (`machinery-auction.ts:131-137`), relist path (`:321+`) | source-verified | PASS |
| Grounded header used | `machineGrounded` gate (`machine-capability.ts:81-92`, `capacity.ts:65,91`) | source-verified | PASS |
| Lost lot credited twice | `combineLossApplied` flag (`harvest.ts:16-19`; `machinery-system.ts:796`); notice dedupe `uniqueNoticeId` | source-verified | PASS |
| Sold header remains in NAV | machine removed on sale; NAV sums remaining (`scoring.ts:461-462`) | source-verified | PASS |
| Second repair claim same tick | no guard (`machinery-repair.ts:65-71,217-233`) | source-verified | **FAIL (F-07b)** |
| Rejected work order leaves cash/inventory unchanged | all gates precede posts (`registry-work-order-harvest.ts:76-273`) | source-verified | PASS |

## Gate summary
Exposed PASS · Reachable PARTIAL (F-04) · Executed PASS · Effective PARTIAL (F-02/F-04/F-05/F-08) · Observable PASS · Settled PARTIAL (F-07b) · Repeatable PARTIAL.

## Findings
F-02, F-04, F-05, F-07b, F-08. See `findings-and-fixes.md`.
