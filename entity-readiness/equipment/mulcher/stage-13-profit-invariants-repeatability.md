# Stage 13 — Profit, invariants and repeatability

The final stage asks the persona to reconcile a fixed-seed 365-day season, repeat
it, and prove guard paths fail safely. No dispatcher probe was authorized, so
this stage is explicitly source-only and reports economic viability as **not
verifiable**.

## Evidence matrix

| Claim | Source symbol / location | Class | Gate |
|---|---|---|---|
| Fixed seed is published once and shared by settlement/auction | `facade.ts#createRun` → `run-config.ts#publishWeatherSeed`; `machinery.ts#auctionRealisedGrossCents` uses `seed` argument | source-verified | Repeatable |
| Four phases / 365 days / 1460 ticks per year | `clock.ts#PHASE_WINDOWS`; `core/calendar.ts#absoluteRunDay`; `tick.ts#runTick` | source-verified | Repeatable |
| Tick order includes machinery (scheduler and Night passes) | `tick.ts#CANONICAL_SYSTEM_ORDER`; `systems.ts#createStandardSystems`; `machinery-system.ts#createMachinerySystem` | source-verified | Executed |
| Invariants on every tick and persisted read | `invariants.ts#assertStateInvariants` | source-verified | Settled |
| NAV includes owned machines, forced-liquidation haircut 0.75 | `scoring.ts:461-462,658,1176` | source-verified | Settled |
| Multi-year state seams (condition, hours, service, intercrop memory) persist across year boundary | `MachineState` fields; `intercropping.ts#terminateIntercrop`; `carry-over.ts` | source-verified | Repeatable |
| Live cost inputs exist (12,000,000¢ purchase, 630,000¢ used, 27,000¢/mo lease, 120¢/L + 15¢ fuel, 2%/5% bulk, 8,500¢ lay-up, 12,000¢ + 2% service, parts/express repair, 3% + 15,000¢ auction) | stage 2/6/7/8/9/11 symbol table | source-verified | Effective (inputs live) |
| Work rate is caller-controlled, and two termination paths bypass machinery | `tools/registry-work-orders.ts:316-320`; `intercropping.ts:354-403` | source-verified | Effective — MUL-003/009 |
| Published reference flags are checked bidirectionally; seed 3 profitable, seeds 1–2 unprofitable | `README.md:3-5`; `CHANGELOG.md:3-14`; `docs/reference/scripted-year-baseline.json` | committed-artifact | historical context only |

## Full trace

- **Public tool/action + exact schema.** Entire mulcher tool surface
  (`buy_machine`, `lease_machine`, `start_work_order`, `configure_machine`,
  `refuel`, `repair_machine`, `schedule_maintenance`, `lay_up_machine`,
  `terminate_crop`, `sell_machine`, auction tools, `get_machinery_status`), all
  phase `M/A/E` or `*`, all with closed provider-facing schemas via
  `exportToolSchemas` (`registry.ts:586-619`).
- **Registration / availability predicate.** `TOOL_REGISTRY` is immutable and
  name-unique (`registry.ts:380-441`); `providerVisibleTools` (520-522);
  `availableToolsForState` (498-517).
- **Handler.** Dispatcher path `createSession` → `invokeTool` → validation
  (`tool-validation.ts#validateToolArgs`, 31-...) → `normalizeToolArgKeys`
  (`dispatcher.ts:1387`) → `tool.invoke` → `toolStatusForCode` → idempotency
  (`dispatcher.ts:774-867,1513-1527`). `invokeBatch` rolls back on failure.
- **Engine mutation.** All acquisitions, work, wear, service, repair, lay-up and
  disposal mutate canonical `FarmState` copies; `applyEffects` recomputes cash
  from the ledger so postings are single-source.
- **Scheduler / Night caller.** `runTick` advances the clock, runs systems in
  `CANONICAL_SYSTEM_ORDER`, and calls `assertStateInvariants`;
  `createMachinerySystem#run` performs fuel, wear, breakdown, service, lay-up
  and cold exposure on the appropriate ticks.
- **Persisted state + invariants.** Machine identity/hours/condition, work orders
  with resume conditions, ledger postings and NAV all survive ticks and phase /
  year boundaries; `assertStateInvariants` runs on snapshot reads.
- **Observation / alert.** `buildObservation`/`observe-alerts` publish deadlines,
  enabling tools and the four-item opportunity slice; `get_machinery_status`
  exposes condition, hours, service countdown and quotes.
- **Ledger / NAV settlement.** `postLedgerEntry`/`applyEffects` post once;
  `scoreFarmRun` counts the asset while owned and proceeds once after sale;
  `terminalSettlementPayout` applies only on forced-liquidation attempts.
- **Exact symbols:** `createRun`, `publishWeatherSeed`, `runTick`,
  `CANONICAL_SYSTEM_ORDER`, `createSession`, `invokeTool`, `validateToolArgs`,
  `normalizeToolArgKeys`, `assertStateInvariants`, `scoreFarmRun`,
  `computeDetailedNav`, `autoResumeDecision`.
- **Evidence class:** source-verified for code; committed-artifact for the
  published reference; no runtime-probed evidence.

## Verdict by gate

Exposed PASS · Reachable PARTIAL · Executed PARTIAL · Effective PARTIAL ·
Observable PARTIAL · Settled PASS · Repeatable **not verifiable at runtime**.

## Technical-support result

**Partially supported.** The dispatcher plumbing, catalog identity, acquisition,
ledger, scoring and most observation loops are live. The mulcher-specific
compatibility, capacity, dry-tank and lay-up gates are not (MUL-001–006), so a
fixed-seed season cannot be said to require or correctly exercise the machine.

## Economic result

**Not verifiable.** Source-only arithmetic proves the cost inputs are live, but
it cannot prove a dispatcher run succeeds. Caller-controlled work rates
(MUL-003) and a zero-cost machine-independent cover-termination path (MUL-009)
mean neither generic reference profitability nor a selected seed establishes
mulcher profitability. No per-seed mulcher NAV/cash delta was computed because
runtime probing was not authorized.

**Stage verdict: partially functional technically; economic viability not
verifiable.**
