# Stage 1 — Identity, catalog and acquisition

Entity: `grain_dryer`. Persona parameters: seed 1 selected but **not executed**; ruleset `standard`; canonical opening; 365-day horizon / 1,460 ticks. Runtime dispatcher probes are **not authorized** — all claims below are source-derived or committed-artifact intent.

## Verdict

- Overall stage verdict: **Not functional for the dryer as a fixed asset**; the `grain_dryer_controller` automation option is a distinct, reachable registration (source-verified).
- Technical support: no `dryer` field exists on `FarmState`, no dryer entry exists in `STRUCTURES`, and `DryerState` is a transient function parameter only. `resolveDryer` always falls back to the provisional 500 bu/h / 0.02 figure. The controller is bought once through `buy_automation` with a scale and cash gate.
- Economic result: controller capital posts once to `equipment`/`cash` and is NAV-counted; dryer acquisition cost, condition and resale basis are **absent**. Entity-level profitability **not verifiable**.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| `DryerState` carries `capacityBuPerHour` + `fuelLitresPerBu` as a live persisted record | committed-artifact intent vs source | prompt §3.1 / `lat.md/crop-operations.md:23` vs `engine/drying.ts:23-26` (interface only), `engine/state/types.ts` (no `dryer` key), `engine/state/storage-state.ts:9-19` | **fail** (DRYER-001): no persisted dryer state anywhere |
| Provisional 500 bu/h and 0.02 gal/bu/point are visible constants | source-verified | `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` `engine/drying.ts:42`; `DRYER_FUEL_GALLONS_PER_BU_PER_POINT` `engine/drying.ts:48`; `PROVISIONAL_DRYER_FUEL_LITRES_PER_BU` `tools/registry/storage.ts:116-117` | pass (as constants) |
| Dryer resolves to one stable ID / one structure entry | source-verified | `STRUCTURES` `engine/scenario.ts:60-109` (barn, shed, hopper bin, fuel tank, water, fence — no dryer) | **fail** (DRYER-001) |
| `grain_dryer_controller` is a distinct, reachable automation option | source-verified | `AUTOMATION_ASSET_KINDS` `engine/automation-assets.ts:14-24`; profile `:111-121`; `buy_automation` `tools/registry/operations.ts:615-640` | pass |
| Acquisition debits cash and owner hours once | source-verified | `buyAutomationAsset` `engine/automation-assets.ts:207-274` posts `equipment`/`cash` once via `postLedgerEntry` `:233-249`; no owner-hour debit in profile | partial (cash once; no owner hours) |
| Provisional vs calibrated distinction visible to agent | source-verified | `estimateStorage` reports `fuelGallonsSource: 'generic_provisional_dryer_baseline'` `tools/registry/storage.ts:988-990`; calibrated band `engine/calibrated-livestock.ts:444,464-470` is an **unused import** at `engine/machinery.ts:6` | **fail** (DRYER-003) |
| Caller cannot set capacity/fuel to an arbitrary favourable value | source-verified | `ignoredDryerArgs` for `capacityBuPerHour`, `fuelLitresPerBu`, `rateCentsPerBu` `tools/registry/storage.ts:401-405`; `resolveDryer` `:123-135` reads only state | pass for capacity/fuel labels; **fail** for `availableHours` (DRYER-002) |

## Full trace

- **Public tool/action + exact schema** — `buy_automation` (`domain: operations`, action `buy_automation`, phase `M/A/E`) at `src/farmbench/tools/registry/operations.ts:614-641`; generated schema keys `['action','assetKind','kind','linkedId']` (`tools/input-schema-fallbacks.json`). `get_automation_status` (phase `*`) at `operations.ts:670-699` reads back condition/service due. There is **no** `buy_dryer`/`build_dryer`/dryer-acquisition tool [source-verified].
- **Registration / availability predicate** — `TOOL_REGISTRY` built/assembled `tools/registry.ts:380-429`; uniqueness asserted `:432-441`; `providerVisibleTools()` `:520-522`; `availableToolsForState` `:498-517` (phase + state predicates). Controller kind admitted by `isAutomationAssetKind` `engine/automation-assets.ts:184-189`; no duplicate controller registration found [source-verified].
- **Handler** — `buy_automation` resolves `assetKind`/`kind` alias (`stringArgAny` `operations.ts:623`) then calls `buyAutomationAsset`, which gates on `scaleFor(state,'acres') >= minScale (60)`, `MAX_AUTOMATION_ASSETS`, and cash `>= capitalCents (900,000)` (`automation-assets.ts:213-224`) [source-verified].
- **Engine mutation** — `buyAutomationAsset` appends `AutomationAssetState` with `id: AUTO-ASSET-n`, `conditionPct: 100` and posts one `equipment`/`cash` ledger pair (`automation-assets.ts:225-262`) [source-verified]. No dryer asset is appended anywhere.
- **Scheduler / Night caller** — controller is executed every Night by continuous automation `runNightAutomations` (`engine/automation.ts:518-550`, called from `engine/scheduler/index.ts:1331`), not by acquisition; acquisition has no lead time or work order [source-verified].
- **Persisted state + invariants** — controller lives in `extendedSystems.automationAssets.assets` declared at `automation-assets.ts:177-182`; `assertStateInvariants` `engine/state/invariants.ts:807` checks lot/machine id uniqueness and `:892-902` safe-integer sweeps, but has **no dryer-specific assertion** because no dryer state exists [source-verified].
- **Observation / alert** — `get_automation_status` publishes every asset plus `wornOut`/`serviceDue`/`enablingTool` (`operations.ts:678-697`); no dryer identity or provisional-vs-calibrated readout exists elsewhere [source-verified].
- **Ledger / NAV settlement** — purchase posts once (`automation-assets.ts:233-249`); NAV counts `automationCapitalCents` proportional to condition (`engine/scoring.ts:190-201`). No dryer capital bucket exists [source-verified].
- **Exact source symbols** — `DryerState` (`engine/drying.ts:23-26`); `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR` (`:42`); `DRYER_FUEL_GALLONS_PER_BU_PER_POINT` (`:48`); `STRUCTURES` (`engine/scenario.ts:60-109`); `StructureState` (`engine/state/storage-state.ts:9-19`); `AUTOMATION_ASSET_KINDS`/`AUTOMATION_ASSET_PROFILES` (`engine/automation-assets.ts:14-24,53-157`); `buyAutomationAsset` (`:207-274`); `buy_automation` (`tools/registry/operations.ts:615-641`); `resolveDryer` (`tools/registry/storage.ts:123-135`); `automationCapitalCents` (`engine/scoring.ts:190-201`).
- **Evidence class** — [source-verified] for all code claims; [committed-artifact] for prompt/design intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Partially | controller tool exposed once; no dryer acquisition tool [source-verified] |
| Reachable | Partially | controller gated by 60-acre scale + cash; dryer itself has no reachable state [source-verified] |
| Executed | Partially | controller purchase posts once; no dryer instance is created [source-verified] |
| Effective | Fail | dryer identity/capacity/fuel never persisted (DRYER-001) |
| Observable + recoverable | Partially | controller status readable; dryer not observable [source-verified] |
| Settled + durable | Partially | controller capital in NAV; dryer absent [source-verified] |
| Repeatable + economical | Not verifiable | no fixed-seed run; no dryer purchase path [source-verified] |

## Findings raised here

DRYER-001 (Critical), DRYER-002 (High), DRYER-003 (High), DRYER-012 (Medium). See `findings-and-fixes.md`.
