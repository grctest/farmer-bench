# Stage 12 — Profit, invariants and repeatability

Entity: `grain_dryer`. Persona parameters: seed 1 selected but not executed; `standard`; canonical opening; 365-day horizon / 1,460 ticks. Runtime dispatcher probes **not authorized**; claims source-derived or committed-artifact intent.

## Verdict

- Overall stage verdict: **Partially functional** (source-derived mechanics; economics **not verifiable**).
- Technical support: `runTick`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants` are live and preserve lot/ledger/controller state across ticks and phases. The committed scripted reference dries a wet lot with `manage_storage dry_batch` before `sell_spot` (`lat.md/runner-scripts.md:11`), proving a source path to terminal state, but no dryer asset is bought and no authorized fixed-seed probe was run.
- Economic result: **Not verifiable** — neither scripted reference profitability nor one seed establishes dryer profitability; no calibrated fuel burn, no dryer capital/resale, and caller-controlled economics (DRYER-002/003/006) make dryer-specific margins unproven.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| A fixed-seed 365-day run reaches terminal state with the dryer | source-verified / committed-artifact | `runTick` `engine/tick.ts:80-106`; canonical driver contract `lat.md/runner-scripts.md:11`; no probe executed | not re-probed |
| Dryer fuel at calibrated band, operator hours, service/repair, shrink/heat, spoilage, commercial fee vs grade premium reconcile | source-verified | fee from catalog rate `storage.ts:137-152,400`; fuel display-only (DRYER-003); controller energy 1c/bu/pt `automation-effects.ts:308`; elevator fee `markets.ts:710`; grade via `settledLotPriceCents` | partial — no full reconciliation possible |
| Second season proves calibration/condition/weather/storage memory durable | source-verified | controller condition persists and wears Nightly (`automation-assets.ts:281-304`); no dryer calibration/condition to persist (DRYER-001/003) | partial |
| Guard paths fail safely | source-verified | cash/capacity/entry guards pass; fuel/calibration/broken-dryer guards absent | partial |
| `runTick`/`buildObservation`/`postLedgerEntry`/`scoreFarmRun`/`assertStateInvariants` preserve dryer state across tick/year | source-verified | `tick.ts:102-104` invariant check; `buildObservation` `observe.ts`; ledger `ledger.ts`; `scoreFarmRun` `scoring.ts`; no dryer state to preserve | partial |

## Full trace

- **Public tool/action + exact schema** — all §3 stages use `manage_storage`, `store_grain`, `buy_automation`, `service_automation`, `sell_spot`, `get_storage_status`; schemas from `tools/input-schema-fallbacks.json` and hand-written entries as cited in stages 1–11 [source-verified].
- **Registration / availability predicate** — `TOOL_REGISTRY` `tools/registry.ts:380-429`; uniqueness `:432-441`; `providerVisibleTools` `:520-522`; `availableToolsForState` `:498-517`; schema export `exportToolSchemas` `:586-644` [source-verified].
- **Handler** — dispatcher boundary `hasValidArgShape`/`validateToolArgs` `runner/dispatcher.ts:1154-1179`, normalization `normalizeToolArgKeys` `:1387`, error classification `:1369-1385` [source-verified].
- **Engine mutation** — `invokeTool` content-addressed idempotency `dispatcher.ts:774-867`; handlers mutate lot/ledger/controller state as traced [source-verified].
- **Scheduler / Night caller** — `runTick` canonical order `engine/tick.ts:26-43,80-106`; `createSchedulerSystem` Night automation `scheduler/index.ts:1331`; market Night shrink `market-system.ts:233-345` [source-verified].
- **Persisted state + invariants** — `assertStateInvariants` on every tick and persisted read `invariants.ts:795-975`, `stateHash` recompute (`engine/facade.ts#stateHash`), snapshot dedup (`persistence/snapshot-storage.ts`) [source-verified].
- **Observation / alert** — `buildObservation` `engine/observe.ts`; notice enabling tools `observe-alerts.ts:1505,1530`; `get_storage_status` [source-verified].
- **Ledger / NAV settlement** — `postLedgerEntry` balanced postings (`engine/ledger.ts`); `scoreFarmRun`/`computeNav` (`engine/scoring.ts:511-604,860-880`); controller capital bucket `:190-201`; no dryer/fuel bucket [source-verified].
- **Exact source symbols** — `runTick` (`engine/tick.ts:80-106`); `CANONICAL_SYSTEM_ORDER` (`:26-43`); `invokeTool` (`runner/dispatcher.ts:798-820`); `idempotencyKey` (`:774-793`); `validateToolArgs` (`runner/tool-validation.ts`); `normalizeToolArgKeys` (`tools/registry-types.ts`); `assertStateInvariants` (`engine/state/invariants.ts:795-975`); `buildObservation` (`engine/observe.ts`); `postLedgerEntry` (`engine/ledger.ts`); `scoreFarmRun`/`computeDetailedNav` (`engine/scoring.ts:511-604`); scripted dry-before-sell (`lat.md/runner-scripts.md:11`).
- **Evidence class** — [source-verified] for all code claims; [committed-artifact] for the reference baseline/design intent; runtime **not re-probed**; no economic success claimed.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | full surface reachable [source-verified] |
| Reachable | Partially | dry loop reachable; dryer asset not |
| Executed | Pass | dispatcher + handlers execute [source-verified] |
| Effective | Partially | drying/grading/settlement real; dryer economics absent |
| Observable + recoverable | Partially | observations/guards partial |
| Settled + durable | Partially | lots/ledger/controller durable; dryer/fuel absent |
| Repeatable + economical | Not verifiable | no authorized fixed-seed run; commission artifacts are dated evidence |

## Findings raised here

DRYER-001 (Critical), DRYER-002 (High), DRYER-003 (High), DRYER-007 (Medium), DRYER-012 (Medium). See `findings-and-fixes.md`.
