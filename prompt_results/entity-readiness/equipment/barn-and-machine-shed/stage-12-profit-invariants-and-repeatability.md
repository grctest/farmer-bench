# Stage 12 — Profit, invariants and repeatability

**Verdict: Not verifiable.** No dispatcher probe or full-season run was executed (not authorized), so no runtime success is claimed. From source, repair is economically exploitable (BMS-02), protection is free and permanent (BMS-04), and neither structure's defining service is tied to its state (BMS-01/BMS-03), so a fixed-seed 365-day season cannot demonstrate barn/shed-specific profitability. Committed artifacts publish a reference year that is unprofitable on seeds 1–2 and profitable on seed 3, but contain no barn/shed profit band.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | All relevant tools registered once. |
| Reachable | Pass | No hidden prerequisites for structure actions. |
| Executed | Pass (source) | Handlers and night systems wired; runtime not re-probed. |
| Effective | Fail | Core services not tied to structures; repair mints NAV. |
| Observable + recoverable | Partial | Codes specific; notices passive. |
| Settled + durable | Pass (source) | State/ledger survive ticks; year rollover clears `layUpYearIndex`; stormMemory (`stormDamagePct`) persists across year boundary until full repair. |
| Repeatable + economical | Not verifiable / Fail (source) | No profitability evidence; source shows mint. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| A fixed-seed 365-day run reaches terminal state with structures | committed-artifact | root `README.md:3-5`, `CHANGELOG.md:5-9` | Published reference exists; runtime not re-probed |
| Structure assets and condition survive next tick/year boundary | source-verified | `engine/tick.ts#runTick:80-149`; `engine/facade.ts#snapshot`; `engine/state/invariants.ts:89` | Confirmed — structures are plain persisted arrays |
| Stored machines/receivables survive next tick | source-verified | `MachineState.laidUp/layUpYearIndex` `engine/state/land-state.ts:75-80`; `engine/ledger.ts#postLedgerEntry:132` | Confirmed for machine flags; no shed linkage |
| Repair posts once and NAV reconciles across tick | source-verified | `engine/scoring.ts#computeDetailedNav:1302`, `#assertNavBreakdownReconciles`; `engine/ledger.ts#assertLedgerBalanced:214` | Source-confirmed; but basis inflation (BMS-02) distorts value |
| Structure profitability established by reference or one seed | committed-artifact / source-verified | `README.md:3` (seeds 1–3 NAVs); `docs/reference/scripted-year-baseline.json` (not re-run) | **Fail** — no structure-specific profit measure; reference is whole-farm |
| Guard paths fail safely | source-verified | Rejection branches across stages 5–11 | Confirmed for tool-level guards; structural failures unenforced |
| `scoreFarmRun` counts structures and their clearances | source-verified | `engine/scoring.ts#rawNavSums:465-468`, `#scoreFarmRun:813` | Partial — asset value counted; no "capacity clearance" or "cover service" bucket |

## Full trace

- **Public tool/action + exact schema.** `repair_structure`, `sell_structure`, `protect_flood_assets`, `lay_up_machine`, `move_herd`, `get_structure_status`, plus `end_phase`/`end_day` to advance the clock. Schemas as documented in stages 1/5/7/10.
- **Registration/availability predicate.** `tools/registry.ts#TOOL_REGISTRY:380`, `#availableToolsForState:498`, `#providerVisibleTools:520`, `#exportToolSchemas:586`; phase gating `tools/registry-types.ts#isToolAvailableInPhase:118`; validation `runner/tool-validation.ts#validateToolArgs:39`; normalization `tools/registry-types.ts#normalizeToolArgKeys:276`; dispatch `runner/dispatcher.ts#invokeTool:798`, idempotency `:775`.
- **Handler.** Summary of all structure-touching handlers: `tools/registry/machinery-repair.ts:306`, `tools/registry/structures.ts:69`, `tools/registry/infrastructure.ts:546`, `tools/registry/machinery-logistics.ts:721`, `tools/registry/housing.ts:223`.
- **Engine mutation.** `state.structures` writes: opening `engine/scenario.ts:500`, wear `engine/finance/household-night.ts:13-29`, storm `engine/infrastructure-assets.ts:343-429`, flood `:466-537`, protect `:432-460`, repair `tools/registry/machinery-repair.ts:347-369`, sale `tools/registry/structures.ts:164-166`.
- **Scheduler/Night caller.** `engine/tick.ts#runTick:80-149` with `CANONICAL_SYSTEM_ORDER`; `engine/finance-system.ts:114` (wear), `engine/events.ts:608-637` (storm/flood), `engine/machinery-system.ts#applyMachineLayUp:990` / `#applyMachineColdExposure:1064`.
- **Persisted state + invariants.** `engine/state/invariants.ts#assertStateInvariants:89` runs each tick and on snapshot reads; per-domain invariants in `state/invariants-extra.ts`/`state/invariants-livestock.ts`; no structure-service invariant (BMS-01/BMS-03).
- **Observation/alert.** `engine/observe.ts#buildObservation` assembles `projectInfrastructureView` (`engine/observe-views.ts:1191-1221`), notices (`:2212-2236`), `assetSales` (`:837-855`); enabling tool mapping `engine/observe-alerts.ts#noticeEnablingTool:1550`.
- **Ledger/NAV settlement.** `engine/ledger.ts#postLedgerEntry:132`, `#accountBalanceCents`; `engine/scoring.ts#scoreFarmRun:813`, `#computeDetailedNav:1302`, structure buckets `:465-468`, write-down `:268-281`, terminal posting `season/attempt.ts#terminalSettlementPosting`.
- **Exact source symbols.** `engine/tick.ts#runTick:80`, `engine/scoring.ts#scoreFarmRun:813`, `engine/ledger.ts#postLedgerEntry:132`, `engine/state/invariants.ts#assertStateInvariants:89`, `engine/observe.ts#buildObservation:1352`, `runner/dispatcher.ts#invokeTool:798`.
- **Evidence class.** source-verified and committed-artifact; **no runtime-probed claims**. Committed artifacts are dated evidence, not proof today's source behaves identically.

## Findings

- **BMS-02 (Critical)** — repair-basis NAV mint makes a "profitable" structure path an accounting artifact.
- **BMS-06 (High)** — one-way disposal breaks a second-year structure cycle.
- **BMS-07 (Medium)** — per-night flood stacking makes year-two condition non-repeatable in a predictable way.
- Economic verdict: **Not verifiable** from source only; no structure-specific profitability shown.
