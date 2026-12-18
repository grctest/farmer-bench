# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable** (source-only audit; no runtime probe permitted). Technical support and economic viability are reported separately.

Persona: seed `ch8-audit-seed-2026` (recorded, not executed), `standard`, opening fleet with the 8-row corn header at condition 60 / 700,000c anchor (persisted quote 525,000c), horizon 365 days / 1,460 ticks / four phases. Evidence class: **source-verified** for mechanics and arithmetic; no **runtime-probed** claim.

## Evidence matrix

| Gate | Result | Evidence (file:symbol / lines) | Class |
|---|---|---|---|
| `runTick` deterministic ordering + invariants | Pass (static) | `engine/tick.ts#runTick` 83–120: 16-system canonical order, summary invariants every tick, full `assertStateInvariants` on `validate`, exact-set assertion prevents silent divergence | source-verified |
| `buildObservation` exposes state/prereqs/next tool | Pass (static) | `engine/observe.ts#buildObservation`, `observe-alerts.ts` lodging/condition/cold/mud alerts with `enablingTool`; `observe-views.ts:1894` quote | source-verified |
| `postLedgerEntry` single-writer / once keys | Pass (static) | `engine/ledger.ts#postLedgerEntry`, `#hasLedgerOnceKey`, `#postOnceKeyedLedgerEntry`; repair/auction/lay-up use once keys; buy/sell post balanced entries | source-verified |
| `scoreFarmRun` includes assets/liabilities and both NAV bases | Pass (static) | `engine/scoring.ts#scoreFarmRun` 1291–, `#collectRawSums` 765–809 (machinery = sum of `resaleValueCents`), `#forcedLiquidationNav` 1242; disposal removes the machine and posts gain/loss | source-verified |
| `assertStateInvariants` survives tick/phase/year boundary | Pass (static) | `state/invariants.ts` duplicate ids, finite bounds, wet-clock shape, unknown machine refs; `dispatcher.ts:1620` post-invoke; `scenario.ts:622–639` opening-fleet anchor invariant at year 0 | source-verified |
| Header/loss history/receivable survive next tick | Pass (static fields) | Lot `combineLossApplied`, machine condition/`coldExposureCount`/`layUpYearIndex`, ledger journal and `finance.cashCents` are persisted state read by the next tick; no runtime snapshot produced | source-verified |
| Second season repeatable | Not verifiable | `machineLaidUpForYear` 733–738 and year rollover stamps exist; `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` resets per year; no second-season run executed | source-verified (mechanism) |
| Guard paths fail safely | Partial (static) | Wrong-header, non-combine, broken header, full bin all have static gates/recoveries (stage 11); activation fleet-ownership hole (High) is a guard-path weakness | source-verified |
| Fixed-seed 365-day run reaches terminal state without harness faults | Not verifiable | Operator forbade tests/dispatcher probes; no run executed | — (no class) |
| Header profitable | Not established | No profitability arithmetic for this header path exists in current source; the scripted reference is a whole-farm artifact and cannot prove one-header profitability | — (no class) |

## End-to-end trace (static)

1. **Public tool / schema.** The season is played through `TOOL_REGISTRY` tools; all header tools and work-order verbs are provider-visible with admitted schemas (`tools/registry.ts#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState` 1054–1088). **Class:** source-verified.
2. **Registration / availability.** Phase locks (`M/A/E` for machinery, `E` for schedule_maintenance, `*`/R for clock/reflect), state prerequisites and domain gates are applied before a handler runs; the dispatcher normalizes aliases (`dispatcher.ts:1361`) and validates (`1362`). **Class:** source-verified.
3. **Handler / engine mutation.** Each handler returns an OK or a coded rejection; the dispatcher commits only OK state and re-checks invariants (`1620`); tick runs the 16 systems in canonical order. **Class:** source-verified.
4. **Scheduler / Night caller.** `createMachinerySystem` (wear, breakdown, cold, delivery, odometer, fire), `createMarketSystem` (wet clocks, co-storage), `createLaborSystem` (pay), `createSchedulerSystem` (orders) all run on their canonical slots. **Class:** source-verified.
5. **Invariants / persistence.** `assertStateInvariants` + `assertSummaryInvariants` guard every tick and post-invoke state; year rollover is a clock advance, not a state reset, so header condition, loss stamps, notices and ledger carry forward. **Class:** source-verified.
6. **Observation / ledger / scoring.** `buildObservation` publishes the next enabling tool; ledger once-keys stop double postings; `scoreFarmRun` marks the terminal farm at holding and forced-liquidation NAV with the machine's `resaleValueCents` in the machinery bucket. **Class:** source-verified.

## Resolved since prior audit

- Invariants at post-invoke boundaries (COMMON/item) resolved at `dispatcher.ts:1620`; this stage accepts that resolution but reports the separate *content* gap as CH8-INVARIANT-GROUNDED.
- CH8-COLD-CAP resolved with the 6-night-per-year cap, which is what makes a second winter season bounded and repeatable in principle.
- GH-04 opening-fleet anchor resolved via `scenario.ts` stamping; it does not establish profitability.

## Findings referenced

- CH8-FLEET-RECORD (High), CH8-USED-NAV (Medium), CH8-SETTINGS (Medium), CH8-LOSS-INPUT (Medium), CH8-FUEL-LOAD (Low), CH8-INVARIANT-GROUNDED (Low) — see `findings-and-fixes.md`. No new stage-12 finding is claimed from static evidence.

## Verdict rationale

**Technical support:** the persistence/invariant/scoring seams for the header, its condition, its loss history and its sale exist in current source with named callers and survive ticks and year boundaries *by construction*. They are source-verified, not runtime-probed. **Economic viability:** not established; a used purchase mints NAV ~59% below price (CH8-USED-NAV), and no fixed-seed header-season run was executed. Because a terminal-state 365-day run cannot be confirmed without a probe, the stage is **Not verifiable**. This verdict does not assert that the header is profitable or unprofitable.

Back to the [pack index](README.md).
