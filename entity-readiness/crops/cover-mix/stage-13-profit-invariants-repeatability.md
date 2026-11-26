# Stage 13 — Profit, invariants and repeatability

Reconciles a fixed-seed 365-day cover-mix year (seed 70/16/7 lb/ac, interseeding, termination, 5,000¢/ac service + 38 lb/ac N + +2% quality + -0.05 weed into the following crop), then a second season, plus guard paths. No sale revenue exists.

## Persona question

Can a fixed-seed season close a cover-mix loop with a once-booked service credit, durable carryover, safe guard failures, and a second season proving it repeats?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| Fixed-seed 365-day run reaches terminal state without harness faults from source structure | source-verified | `engine/tick.ts#runTick:80`, `runner/dispatcher.ts#invokeTool:798`, `#invokeBatch:1557`, `engine/facade.ts#endPhase` | Pass (structure) — runtime not re-probed |
| Service credit booked once into NAV | source-verified | no writer (`crop-completion.ts:639,679`; `scoring.ts:813`) | **Fail (CM-01)** |
| 38 lb/ac N + +2% quality + -0.05 weed reach following crop | source-verified | `crop-operations.ts:981` (zero); `fieldHistory` never contains cover_mix (CM-03) | **Fail (CM-02, CM-03)** |
| Blend seed 70/16/7 reconciled | source-verified | only `seed_rates[0]` consumed (`registry-work-order-planting.ts:595`, `crop-completion.ts:460`) | **Fail (CM-07)** |
| Invariants + snapshots survive tick/phase/year boundary | source-verified | `state/invariants.ts#assertStateInvariants:89`, `ledger.ts#assertLedgerBalanced:214`, `persistence/snapshot-storage.ts` | Pass (general) |
| Guard paths fail safely (failed establishment, late termination, attempted sale) | source-verified | `createHarvestWorkOrder` `UNPRICED_CROP`; `sell_spot` `INVALID_SALE`; `grazeCoverCrop` preconditions; `applyCoverTermination` no-op without biomass | Partial (no economic signal) |
| Second season durable and attributable | source-verified | `ROTATION_INTERVAL_YEARS.cover_mix = 0` (`crop-quality.ts:540`); carryover unreachable (CM-03) | Fail |
| Separate technical-support and economic verdicts | source-verified | this document | Pass |

## Full trace

- **Public tool/action + schema:** full tool surface via `createSession` (`dispatcher.ts:355`) → `invokeTool` (`:798`) → dispatcher validation (`tool-validation.ts#validateToolArgs:39`), alias normalization (`registry-types.ts#normalizeToolArgKeys:276`, `#TOOL_ARG_ALIASES:206`), phase gating (`registry-types.ts#isToolAvailableInPhase:118`), and `providerVisibleTools`/`exportToolSchemas` (`registry.ts:520,586`).
- **Registration/availability predicate:** `TOOL_REGISTRY` assembled once (`:380`), uniqueness at `:432-441`, `availableToolsForState:498`, `isToolAvailableInPhase:118`. No duplicate registrations for cover-mix-related tools were found.
- **Handler:** planting (`registry-work-order-planting.ts:385`), termination (`registry-work-orders.ts:1412`), companion seams (`intercropping.ts`), sale refusal (`markets-tool-sell-spot.ts:88`).
- **Engine mutation:** stand creation with zero yield potential (`crop-completion.ts:577`); termination with zero N (`crop-operations.ts:981`); no service credit; field history never records cover_mix.
- **Scheduler/Night caller:** `runTick` (`tick.ts:80`) → scheduler (`scheduler/index.ts:1623,1674`) → night finance (`finance-system.ts#createFinanceSystem`) → scoring (`scoring.ts:813`). No cover-credit settlement in any pass.
- **Persisted state + invariants:** work orders, stand, soil N, residue, fieldHistory, ledger and inventory all validated (`invariants.ts:89`); stored residue is zero. Snapshot dedup in `snapshot-storage.ts#writeSnapshotImpl`.
- **Observation/alert:** `buildObservation` (`observe.ts:1669`) publishes alerts/opportunities; no cover-credit or termination-deadline alert. `get_field_status` lacks biomass/N-credit fields (CM-05).
- **Ledger/NAV settlement:** `postLedgerEntry` (`ledger.ts:132`) receives no service credit; `scoreFarmRun` (`scoring.ts:813`) has no cover-mix bucket. Economic loop is source-proven absent.
- **Exact source symbols:** `tick.ts:80`; `dispatcher.ts:355,798,881,1557`; `tool-validation.ts:39`; `registry-types.ts:118,206,276`; `registry.ts:380,432,498,520,586`; `crop-completion.ts:577,639,679`; `crop-operations.ts:981`; `crop-quality.ts:540`; `invariants.ts:89`; `ledger.ts:132,214`; `scoring.ts:813`; `observe.ts:1669`.
- **Evidence class:** source-verified; rule-set/horizon arithmetic proves the credit/benefit are absent, but no dispatcher path was executed.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Complete tool surface registered once. |
| Reachable | Pass | Tools reachable with standard prerequisites. |
| Executed | Partial | Actions execute; their cover-mix effects are blank. |
| Effective | **Fail** | No service credit, N credit or carryover (CM-01/02/03). |
| Observable/recoverable | Fail | No covering observation or deadline. |
| Settled/durable | **Fail** | Nothing posts or inherits. |
| Repeatable/economical | **Fail** | Second season cannot inherit; no counterfactual run. |

## Stage verdict

- Technical support: **Not functional** — the end-to-end cover-mix loop does not exist in current source.
- Economic viability: **Not functional / Not verifiable** — no service income, no sale, no counterfactual; no profitability claim.
