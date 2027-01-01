# 01 — Orientation

**Audit context:** seed 1 (declared), standard ruleset, standard opening (field `F-001`, 40 ac, cash 10,000,000c, line 5,000,000c), 365-day horizon. Runtime not re-probed.

## Scope

`get_perennial_profiles`, `get_perennial_status`, `get_field_status`, `get_observation`: bearing ages, care windows, establishment cost, training factors, `paybackBeyondHorizon`, overdue-care alerts before capital is committed.

## Trace

| Gate | Evidence (symbol) | Class |
|---|---|---|
| Exposed | `get_perennial_profiles` order 150.85, domain `field_work`, phase `*`, readOnly; `get_perennial_status` order 150.8, phase `*`, readOnly — `perennialBlockToolEntries` (`tools/registry/perennial-blocks.ts:582,639`) | source-verified |
| Exposed (schemas) | Neither tool has a hand schema → `fallbackInputSchema` generates a closed schema (`additionalProperties:false`); `exportToolSchemas` exports them via `providerVisibleTools()` | source-verified |
| Exposed (field/observation) | `get_field_status` (`tools/registry/observability.ts:504`, attaches `perennialBlock: perennialBlockView(...)` at 611‑615); `get_observation` (`tools/registry/observe.ts:328`) | source-verified |
| Reachable | No `available`/`prerequisite` predicate on the two perennial reads; `availableToolsForState` admits them in every phase (`phase: '*'`) | source-verified |
| Executed | Read-only `invoke` closures in `perennialBlockToolEntries`; no state mutation (`state` returned unchanged) | source-verified |
| Effective | Data derived from `PERENNIAL_PROFILES`, `TRAINING_SYSTEM_FACTORS`, `perennialBlockView`, `perennialBlockAlerts`, `perennialPaybackAlerts` — no caller labels | source-verified |
| Observable | Observation `perennialBlock` block (bearing gate, `yearsToBearing`, `horizonYears`, `bearsWithinHorizon`, care windows, `nextTool`, `paybackBeyondHorizon`, removal preview) built in `observe-alerts.ts:4372`; alerts merged in `observe-views.ts:7612‑7613` | source-verified |
| Settled/durable | No ledger or NAV write; reads persisted `fields[].perennialBlock` and `structures[]` | source-verified |

## Detail

- **`get_perennial_profiles`** returns, per profile: `bearingAgeYears`, `careWindows.dormantPrune/fruitThin` (inclusive days), `establishmentCostCentsPerAcre`, `yieldLbPerAcreAtBearing`, `priceCentsPerLb`, `realizableValueCentsPerAcre`, `noMonetizationPath` (`bearingAgeYears > 1`), `inHorizonSaleOutlet` (`sell_perennial_fruit` only for bearing age 1), `yearsToBearing` (`= bearingAgeYears`), training systems with yield/cost factors, `provisional` block for strawberry, and `ownerHourGate` disclosure (`PERENNIAL_OWNER_HOURS` + `OWNER_OPERATOR_BANDS.maxHoursPerDay = 12`). Evidence: source-verified.
- **`get_perennial_status`** returns per block: `yearsToBearing = max(0, bearingAge - ageYears)`, `salvageValueCents` from `structures`, `realizableValueCents`, `establishmentCostCents`, `costVsRealizableValue` (realizable − salvage), `realizableValueMinusEstablishmentCostCents`, `paybackBeyondHorizon`, warning text, and `alerts: perennialBlockAlerts(state).length`. Evidence: source-verified.
- **Overdue-care alerts** `perennial:prune:<field>`, `perennial:thin:<field>`, `perennial:frost:<field>`, `perennial:disease:<field>`, `perennial:harvest:<field>` carry `expectedWindow`, `nextOpenDay`, `nextOpenYearIndex`, `enablingTool`; surfaced in the observation via `perennialBlockAlerts`. `perennialPaybackAlerts` adds `perennial:<field>:payback`. Evidence: source-verified.
- **Pre-commitment arithmetic matches the horizon**: `PERENNIAL_RUN_HORIZON_YEARS = ceil(365/365) = 1`; apple/grape/peach/cherry report `noMonetizationPath: true` and `paybackBeyondHorizon` before any capital is committed. Evidence: source-verified.

## Status

- Exposed: pass · Reachable: pass · Executed: pass (read-only) · Effective: pass · Observable: pass · Settled: n/a
- **Verdict: functional (source-verified; runtime not re-probed)**
- Open issues: F-03 (misleading "N days late" before a window opens), F-05 (`yearsToBearing` in profiles is off by one vs status/view), F-10 (`bearsWithinHorizon` off-by-one for a 2-year profile, latent).

## Post-remediation status (2026-12-31)

F-03, F-05 and F-10 are implemented and verified (`tests/unit/agent-readiness-v6-perennial-orchard-farmer.test.ts`). The stage is functional: profiles publish `yearsToBearing` matching status, `firstHarvestDay`/`bearsWithinHorizon` use absolute bearing years, and alerts no longer report false lateness. F-02 adds the `availableLiquidityCents`/`affordableAcresForLiquidity`/`noAffordableBlock` pre-commitment fence.
