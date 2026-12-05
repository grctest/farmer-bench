# 82 — Verification

## Method (hard-constraint compliant)

- Tools used: read/glob/grep + `lat_locate` only. No bash/shell, no tests,
  lint, typecheck, `lat check`, scripts, or providers were run.
- Writes only under `prompt_results/agent-readiness-v6/fuel-logistics-farmer/`.
  No source/tests/catalogs/`lat.md`/prompts modified.
- Runtime **not re-probed**: no claim of dispatcher success is made anywhere;
  stage "Functional" means source-level closure of the trace only.
- Seed/ruleset/horizon for evidence: no probe seed exists. Ruleset is the
  single mode described in `README.md` (**committed-artifact**). Horizon
  claims are 365-day source arithmetic (**source-derived**).

## Docs read

- Prompts: `prompts/scenario-prompts/82-fuel-logistics-farmer.md` (full).
- `README.md`, `CHANGELOG.md` (full).
- `lat.md/` root inventory via glob (59 non-test files listed in
  verification of prompt 83 for the shared inventory method); deep-read:
  `lat.md/machinery-labor.md` (Fuel and logistics, Machinery wear, Labor,
  Inputs and upkeep), `lat.md/compliance-trade.md`. `lat_locate` returned
  no matches for section queries, so direct reads were used per prompt §1.
  Named files `lat.md/agent-readiness.md`, `remediation-state.md`,
  `code-quality-improvements.md`, `navigation.md` do not exist in the root
  glob (**source-verified absence**); treated as unavailable leads.
- Prior audits were not consulted for findings (formed source-first);
  prompt §"Current implementation notes" leads were re-checked at current
  owners: F1 still open (scheduler leg), F2 still open (no rationing call
  in refuel path), F3 reframed as dual pricing authority (F3 here).
  `deliveredFuelPriceCentsPerL` exists in both `engine/machinery.ts:1276`
  and scheduler-local `engine/scheduler/index.ts:1763` — the "shared helper"
  feeds only the non-regime fallback via `fuelConsumptionPosting`.

## Symbol existence / caller checks (grep-verified)

- `FUEL_BULK_DISCOUNT_TIERS`, `fuelBulkDiscountRate`, `fuelDeliveryCostCents`
  — `engine/fuel-pricing.ts:15,26,42`. Callers: `machinery-logistics.ts`,
  `engine/power-system.ts:356`, `engine/automation-effects.ts:498`.
- `dieselQuoteCentsPerL` — `engine/machinery.ts:1329`; callers
  `machinery-logistics.ts:790`, `inputs.ts:975` (TMR), `engine/observe.ts:249`
  (no catalog — F5).
- `machineFuelBurnL:1458`, `machineWeightFuelUpliftPct:1218` (live caller
  `machinery-system.ts:1013`), `fuelBurnAgainstReserve:1399` (caller
  `machinery-system.ts:425`), `lowFuelReserveObservation:1375` (callers
  `machinery-system.ts:2261`, `observe.ts:232`, `observe-views.ts:3005`),
  `refuelTank:598`, constants `:1292,:1298`.
- `refuelToolEntry` — `machinery-logistics.ts:755`, registered via
  `machineryToolEntries` (`tools/registry/machinery.ts:2004`).
- `placeInputOrder` — `engine/input-market.ts:578` (only definition;
  machinery.ts:1320 is a comment).
- `createMachinerySystem`/`deliverDueFuel` — `machinery-system.ts:258,1076`;
  called in `createStandardSystems` (`engine/systems.ts:190`).
- `postWorkOrderCosts` — `engine/scheduler/index.ts:1865`.
- `supplyShockPriceMultiplier`/`rationedSupplyQuantity` —
  `engine/supply-shocks.ts:109,180`; fuel callers in quote path and
  `tools/registry/market-input-quote.ts:65,83`; **no caller in refuel path**.
- Common: `TOOL_REGISTRY`/`availableToolsForState`/`providerVisibleTools`/
  `exportToolSchemas` `tools/registry.ts:584,745,771,837`;
  `validateToolArgs` `runner/tool-validation.ts:106`;
  `invokeTool` `runner/dispatcher.ts:967` (existence only);
  `buildObservation` `engine/observe.ts:2965`;
  `postLedgerEntry` `engine/ledger.ts:147`;
  `scoreFarmRun` `engine/scoring.ts:1033`;
  `assertStateInvariants` `engine/state/invariants.ts:118`.

## Arithmetic spot-checks (source-derived, not runtime)

- Tier example: 1,000L at quote 120 → purchase `1000*135*0.95 = 128,250c`;
  regime burn of 100L at `mult=1` → `100*135 = 13,500c` expense with no tier,
  i.e. 142.5c/L effective vs 128.25c/L paid — the F1 gap in miniature.
- Rationing example: active 40% fuel rationing ⇒ `order_input` 1,000L →
  400L (`placeInputOrder:717-722`); yard `refuel` 1,000L → 1,000L scheduled
  (no rationing call) — F2.
