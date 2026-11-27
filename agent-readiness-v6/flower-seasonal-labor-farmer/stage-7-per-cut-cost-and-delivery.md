# Stage 7 — Per-cut cost and delivery commitments (flower seasonal-labor)

**Stage verdict:** Not functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**; committed-artifact note.

**Scope:** combine cut counts with `hiringCostCents`, wage bands, onboarding hours, and `directCapacityRemaining`/`get_market_standing`; verify each cut carries a real labor charge, florist delivery windows bind standing, and a short crew produces an actionable alert rather than a silent miss.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/labor.ts#laborToolEntries:307`; `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries:92` | source-verified | Labor/sale tools registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | No cut-count or delivery-window key. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | — |
| Handler | `src/farmbench/engine/labour-management.ts#hireWorker:22`; `src/farmbench/tools/registry/market-channels.ts:320-588` | source-verified | Hire and sale handlers live. |
| Engine mutation | `src/farmbench/engine/labour-management.ts#hiringCostCents:677`; `src/farmbench/engine/direct-channels.ts#directCapacityRemaining:47`, `#deliveryWindowStandingDelta:131`; `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock:128`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:123` | source-verified | Hiring cost and channel standing live generically. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertStandingDutiesState:1426`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` | source-verified | Duty standing bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts:1717`, `#crewPayRampProjection:2194` | source-verified | Pay/ramp alerts, no flower delivery-miss alert. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | source-verified | Hiring/payroll cash posts. |

## Positive path

Hiring cost and channel standing are real: `hiringCostCents:677` posts real cash, `directCapacityRemaining:47` and `deliveryWindowStandingDelta:131` gate channel volume/standing, `buyerStandingBlock:128` gates buyers, and `settledLotPriceCents:123` refuses caller marks (`market-sale-paths.ts:120-122,184-189`).

## Negative / guard path

There is no cut count to charge and no florist delivery commitment tied to a crew: no cut work order (`TOOL_ARG_KEYS_BY_NAME:226`), no per-stem wage basis (`dailyLaborCycle:134` charges daily hours), and no crew-linked delivery window in `directCapacityRemaining:47`/`buyerStandingBlock:128`. A short crew produces no flower-specific alert — `domainObservationAlerts:1717` and `crewPayRampProjection:2194` report pay/ramp only. `markets.json#channels:3` has no florist channel. The committed baseline (committed-artifact, `README.md:3`) is not a crew-flower comparator.

## Findings

- **FL-02 / FL-03 (Critical):** add a per-cut labor rate and a florist delivery commitment bound to crew standing — see [findings-and-fixes.md](findings-and-fixes.md).
