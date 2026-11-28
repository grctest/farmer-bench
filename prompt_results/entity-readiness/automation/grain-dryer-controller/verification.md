# Verification — Grain dryer controller (`grain_dryer_controller`)

## Frame

- Seed: 'farmbench' (engine default; standard scheduler passes the run seed)
- Ruleset: standard systems (createStandardSystems), ruleset default
- Opening: late-game opening with the target enterprise already at/above min scale, cash >= capital
- Horizon: 365 days / 1 crop year; a second season is described but not re-run
- Order of work: design docs (lat.md non-test, README, CHANGELOG) → persona → source-first trace → re-check of prior claims. No `bun test`, no full check chain, no live model provider.

## Evidence classes used

- **source-verified:** direct reads of current `src/farmbench/engine/automation-assets.ts`, `automation-profiles.ts`, `automation.ts`, `automation-effects.ts`, `power-system.ts`, `farm-security.ts`, `finance/transfers-night.ts`, `tools/registry/operations.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `engine/tick.ts`, `engine/systems.ts`, `engine/observe-views.ts`, `engine/scoring.ts`, `engine/state/invariants.ts` and `lat.md/*.md`.
- **committed-artifact:** `CHANGELOG.md` remediation entries; dated evidence, not proof of today's behaviour.
- **runtime-probed:** none. A minimal fixed-seed public-dispatcher probe was not authorized; runtime behaviour is marked **not re-probed**.
- **historical:** stale prior-audit claims, retained only to show what changed.

## Now-fixed items (removed from the current finding set)

- Automation asset helpers are **not test-only any more**: `automation-assets.ts#automationServiceObservation` / `#automationAssetConditionAlerts` are called live by `operations.ts#get_automation_status` (lines 954-955) and by `observe-views.ts` (line 2954); `power-system.ts#lowGeneratorReserveAlert` is called live by `operations.ts#get_power_status` (line 1034) and `observe-views.ts` (line 2915). The stale "test-only caller" claim is resolved. [source-verified]
- Provider-facing exported schemas are **no longer empty closed objects**: `registry.ts` (lines 590-630) injects a generated closed `inputSchema` at registry construction, and `input-schema-fallbacks.json` now carries the automation handler keys (`buy_automation`: assetKind/kind/linkedId; `set_automation`: ruleType/rule_type/triggerPct/amount/kind; `release_beneficials`: beneficialId/beneficial_id/fieldId/field_id). The stale "schema hides every argument" claim is resolved. [source-verified]
- `lat.md/scheduler.md#Capital automation` now states the rule layer is authoritative (an unbound asset records `no_enabled_rule`) and that saved labour changes schedulable capacity, not cash. The stale "continuous without a rule" and "saved labour never used" doc claims are resolved. [source-verified]
- Year-boundary maintenance is now posted once per asset by `automation-assets.ts#chargeAutomationAnnualMaintenance`, called from `automation.ts#runNightAutomations` (line 390); and the still-required hands are charged nightly by `#chargeAutomationLabourNight` (line 391). Earlier "no upkeep cost" claims are resolved. [source-verified]
- CHANGELOG.md (committed artifact, Unreleased) records the readiness remediation waves that wired dead helpers, posted NAV buckets and refreshed provider schemas. Treated as dated, not as proof of today's behaviour. [committed-artifact]

## Source-defined constants consumed

- capital 900,000c, maintenance 70,000c, 8 kW, saved 0.5h/day, still-required 0.25h/day, minScale 60 acres, ruleKind `overnight_work_continuation`.
- MAX_AUTOMATION_ASSETS = 20; AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10; GENERATOR_LOW_RESERVE_NIGHTS = 2; GENERATOR_BURN_L_PER_KW_NIGHT = 0.05; DIRECT_LABOUR_CENTS_PER_HOUR = 1,800.

## Trace completeness checklist

- [x] registry entry count / phase / domain / provider visibility / generated schema
- [x] availableToolsForState prerequisites
- [x] handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → invariants
- [x] success and rejection/rollback paths; idempotency; profile-derived economics; units
- [x] second-season/persistence reasoning (source-only)
- [ ] fixed-seed 365-day runtime run — **not re-probed** (no authorization)

## Verdict

Technical: Partial — core loop wired, but A-F1, A-F2, A-F3, D-F1 remain.
Economics: not verifiable from source alone; the posted-cost arithmetic is source-derived, while benefit settlement was not exercised at runtime.
