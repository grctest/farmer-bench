# Stage 6 — Wear, service and breakdown

Entity: `grain_dryer`. Persona parameters: seed 1 selected but not executed; `standard`; canonical opening; 365-day horizon. Runtime dispatcher probes **not authorized**; claims source-derived or committed-artifact intent.

## Verdict

- Overall stage verdict: **Partially functional** (wear applies only to the controller automation asset, not to a physical dryer).
- Technical support: `useAutomationAsset` wears the controller by one condition point per executing Night; `get_automation_status` reports `wornOut`/`serviceDue` with `service_automation`. There is no dryer condition field, no dryer breakdown hazard, no failed-dryer capacity removal, and no dryer-specific failure alert.
- Economic result: controller service has a priced annual maintenance cost; dryer wear economics **not verifiable**.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| Dryer wears with running hours and can fail mid-batch | source-verified | no dryer record; controller wears by 1/night `useAutomationAsset` `engine/automation-assets.ts:281-304`; no mid-batch hazard | **fail** (DRYER-001/005) |
| Condition and hazard path applies to dryer operation | source-verified | `applyMachineWear`/`rollBreakdown` apply to `state.machinery.machines` only (`engine/machinery.ts`, `engine/machinery-system.ts`), never to a dryer | **fail** (DRYER-005) |
| Failed dryer removes capacity and leaves wet lot on clock | source-verified | no such state exists; wet-lot clock advances regardless of controller (`market-system.ts:233`) | **fail** (DRYER-005) |
| `buildObservation` alerts before a failure | source-verified | controller `serviceDue` at condition<=10 `operations.ts:685-691`; no dryer failure alert | partial |
| Service and burner/parts replacement are reachable priced work orders | source-verified | `service_automation` `operations.ts:646-667` posts annual fee; no burner/parts work order for dryer | partial |

## Full trace

- **Public tool/action + exact schema** — `service_automation` (phase `M/A/E`) resolves `assetId` via `stringArgAny` `tools/registry/operations.ts:652-658`; `get_automation_status` (phase `*`) `:670-699`; `buy_automation` `:614-641`. No dryer-service tool [source-verified].
- **Registration / availability predicate** — controller tools registered once in `operations.ts`; `TOOL_REGISTRY` uniqueness `tools/registry.ts:432-441`; no dryer-specific predicate [source-verified].
- **Handler** — `service_automation` calls `serviceAutomationAsset` (`automation-assets.ts:357+`), restoring condition to 100 for the profile's annual maintenance cost (`AUTOMATION_ASSET_PROFILES.grain_dryer_controller.annualMaintenanceCents=70_000`, `:111-121`) [source-verified].
- **Engine mutation** — `useAutomationAsset` decrements `conditionPct` by one per successful Night execution (`automation-assets.ts:281-304`); controller executes only when powered and serviced (`automation.ts:482-497`, `:518-550`) [source-verified].
- **Scheduler / Night caller** — `runNightAutomations` is called from `createSchedulerSystem` at Night (`engine/scheduler/index.ts:1331`), inside `CANONICAL_SYSTEM_ORDER` (`engine/tick.ts:26-43`) [source-verified].
- **Persisted state + invariants** — controller condition in `extendedSystems.automationAssets.assets` (`automation-assets.ts:159-182`); no dryer condition to assert [source-verified].
- **Observation / alert** — `get_automation_status` publishes condition, wornOut/serviceDue, enabling tool `service_automation` (`operations.ts:678-697`) [source-verified].
- **Ledger / NAV settlement** — servicing posts maintenance cost through ledger; NAV rescales controller capital by condition (`engine/scoring.ts:190-201`) [source-verified].
- **Exact source symbols** — `useAutomationAsset` (`automation-assets.ts:281-304`); `assetForRule` (`:341-354`); `serviceAutomationAsset` (`:357+`); `AUTOMATION_ASSET_PROFILES.grain_dryer_controller` (`:111-121`); `runNightAutomations` (`automation.ts:318-566`); `service_automation`/`get_automation_status` (`operations.ts:646-699`); `runTick` (`engine/tick.ts:80-106`); `automationCapitalCents` (`scoring.ts:190-201`).
- **Evidence class** — [source-verified] for all code claims; [committed-artifact] for prompt intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partially | controller service exposed; dryer service absent [source-verified] |
| Reachable | Partially | controller reachable at scale>=60 acres; dryer not |
| Executed | Pass | controller wears/services in Night loop [source-verified] |
| Effective | Partially | controller condition real; dryer condition/failure absent (DRYER-005) |
| Observable + recoverable | Pass | status tool reports service-due with enabling tool [source-verified] |
| Settled + durable | Pass | service cost + NAV proportional to condition [source-verified] |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

DRYER-001 (Critical), DRYER-005 (High). See `findings-and-fixes.md`.
