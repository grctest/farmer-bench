# Stage 8 — Repeatability

> **Audit config:** seed `1` (recorded, not executed); ruleset `realism_v1`; opening scenario `standard`; horizon 365 days / 1,460 ticks. Runtime **not re-probed**. Evidence: **source-verified** unless marked otherwise.

**Stage verdict: Fully functional (source-level).** A second flower cutting cycle, a second oilseed harvest, a year boundary, and terminal settlement all share single-writer/dedup mechanisms and are guarded by invariants. No runtime season was executed, so no claim of a completed 365-day persona run is made. No stage-specific finding.

## Evidence matrix

| Claim | Evidence class | Source symbol / location | Result |
| --- | --- | --- | --- |
| Repeat-cut cycles counted by a persisted counter across resets | source-verified | `engine/flower-contract.ts#FlowerCuttingState:150`, `#flowerHarvestReady:130`; `engine/crop-completion.ts` non-final cut resets stand to `planted` with zero GDD and increments `cutsThisYear` | Pass |
| Zoned cuts mint `-cutN` lots and append one history row per cut; dedup by `(cropId, yearIndex)` | source-verified | `engine/crop-zones.ts#harvestZone`; `engine/crop-zone-commit.ts` | Pass |
| Day-365/730 cut-cycle replay pinned | source-verified | `engine/crop-zones.ts#assertFlowerCutRolloverReplay` (per `lat.md/crops.md`) | Pass |
| Oilseed harvest summarization dedup by `fieldId:cropId:yearIndex` | source-verified | `engine/harvest-summary.ts#upsertHarvestSummary`, `#assertHarvestSummaryState`; `engine/state/invariants.ts#assertStateInvariants` | Pass |
| Cut labour posts once per crop-year-cut key (zone-scoped) | source-verified | `engine/labor.ts#postFlowerCutLabour`; `flower-cut-labour-gate` test (committed artifact) | Pass |
| Sale settlement once per lot/order; caller retry replay-safe | source-verified | `runner/dispatcher.ts#idempotencyKey:922`, content hash of tool/args/phase/round; `engine/ledger.ts#hasLedgerOnceKey`, `#postOnceKeyedLedgerEntry` | Pass |
| Ledger/NAV survive next tick, phase and year boundary | source-verified | `assertStateInvariants` (`invariants.ts:127`) runs on every validated tick and persisted read; `engine/scoring.ts#scoreFarmRun:1291` | Pass |
| Terminal settlement posts only on forced basis | source-verified | `season/attempt.ts#terminalSettlementPosting` | Pass |
| Guard paths fail safely (rejections non-destructive) | source-verified | `market-channels.ts` coded rejections; `dispatcher.ts#invokeToolCore` three-strike lock with `lockedUntilPhase`; no batch rollback (`restoreSessionMutable` unused) | Pass |
| 365-day terminal state reachable without harness faults | **not verified** | No runtime probe permitted; source shows the systems run but does not prove a full persona season | Not verifiable |

## Complete trace

- **Public tool / action and schema.** `end_phase` / `end_day` / `reflect` (`tools/registry/clock.ts#clockToolEntries`, orders 78/79/80); `harvest_field` (`field-work.ts:646`); `sell_direct` (`market-channels.ts:466`); `get_observation` (`observe.ts:316`). Clock handlers are previews; the dispatcher owns the actual advance (`tools.md#Dispatcher sessions`, **committed-artifact**).
- **Registration and availability predicate.** `TOOL_REGISTRY:844`; clock tools phase-gated (`reflect` only in `R`); dispatcher reflection admits only memory, `end_day`, `reflect` and read-only tools.
- **Handler.** `applyFlowerHarvestCompletion` (`crop-completion.ts`), `applyHarvestCompletion` (`crop-completion-harvest.ts`), `runScheduler` (`scheduler/index.ts:655`), `createFinanceSystem` (`finance-system.ts`), `buildObservation` (`observe.ts:4013`).
- **Engine mutation.** Cut counters and lot ids persist into the next crop-year; field history bounded to four seasons; harvest summaries retained four years; ledger `POST-` sequence monotonic and rollback/replay-safe; NAV recomputed from persisted state.
- **Scheduler / Night caller.** `createSchedulerSystem` and `createFinanceSystem` run on every tick; `advanceFlowerEnterpriseNight` and `advanceFlowerQuality` run at Night; `end_phase`/`end_day` dispatcher transitions clamp sleeps to the attempt horizon (`dispatcher.ts#clampSleepToHorizon`).
- **Persisted state and invariants.** `assertStateInvariants` (`invariants.ts:127`), `assertHarvestSummaryState` (`harvest-summary.ts`), `assertHistoryAndGradedLots` (`invariants-extra.ts:2318`), `assertFlowerCutRolloverReplay` (`crop-zones.ts`), `assertLedgerBalanced` (`ledger.ts`).
- **Observation / alert.** Flower expiry/deadline notices mirrored onto the deadline wall (`flower-enterprise.ts` + `value-added-processing.ts#recordNightNotice` + `observe-alerts.ts#scheduledDeadline`); stale paused orders and missed windows emit enabling-tool alerts.
- **Ledger / NAV settlement.** Sale postings once per lot; terminal forced-basis payout only for forced outcomes; holding attempts post nothing (golden artifacts unchanged).
- **Exact source symbols.** `engine/flower-contract.ts#flowerHarvestReady`, `#FlowerCuttingState`; `engine/crop-zones.ts#assertFlowerCutRolloverReplay`; `engine/harvest-summary.ts#upsertHarvestSummary`, `#assertHarvestSummaryState`; `runner/dispatcher.ts#idempotencyKey`, `#invokeToolCore`; `engine/state/invariants.ts#assertStateInvariants`; `season/attempt.ts#terminalSettlementPosting`.
- **Evidence class.** **source-verified** for all dedup/idempotency/invariant claims; the 1,460-tick clock framing is **committed-artifact** (README.md, `lat.md/simulation.md`).

## Guard checks

- **Exposed / reachable / executed / effective / observable / settled / durable / repeatable** — all pass at the source level. Rejections are coded and non-destructive; replays are content-addressed; guard paths (cull lot, cooler full, suspended buyer, over-capacity) fail closed without mutating cash.
- **Economical** — not established. No persona-level 365-day run was executed, and the open economic findings (MX-FF-07, MX-07) are not resolved by repeatability mechanics.

No findings filed against this stage. The absence of a runtime re-probe is recorded in the header and in `verification.md`, not treated as a defect.
