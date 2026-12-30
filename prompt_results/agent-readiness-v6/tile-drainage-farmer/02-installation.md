# 02 Installation

## Scope

Trace `install_tile`: field aliases, spacing/depth/coefficient bounds, frozen-ground and cash
gates, catalog-derived cost, ledger posting, and the registry `M/A/E` phase versus dispatcher
mutation locks.

## Evidence matrix

| Gate | Exact source | Result | Class |
|---|---|---|---|
| Registration | `field-work.ts#fieldWorkToolEntries` order 19, name `install_tile`, domain `field_work`, action `install_tile`, phase `'M/A/E'`, no placeholder | exactly one entry (**source-verified**) | source-verified |
| Provider schema | generated closed schema (`fallbackInputSchema`) from `fallbackArgKeysFor('install_tile')`; properties include `action`, `verb`, `field_id`, `spacingM`, `depthM`, `drainageCoefficientMmPerDay`, `tileCondition`, `waterwayCondition`, `waterwayFraction`, `wetSpotFraction`, `dry_run`; no `required` array | survives `validateToolArgs`; handler validates `fieldId` (**source-verified**) | source-verified |
| Aliases | `normalizeToolArgKeys` (`registry-types.ts`) mirrors `field_id`→`fieldId`; handler `stringArgAny(input,'fieldId','field_id')` | works (**source-verified**) | source-verified |
| Availability | `availableToolsForState` → phase `M/A/E`; no `prerequisite`; not `placeholder` | reachable in M/A/E (**source-verified**) | source-verified |
| Phase locks | dispatcher `isToolAvailableInPhase` → `PHASE_NOT_ALLOWED`; non-interactive night guard also refuses non-read-only tools | `M/A/E` only (**source-verified**) | source-verified |
| Dry run | `field_work` ∈ `DRY_RUN_DOMAINS` → `withDryRunEntries` wraps the mutation; `dry_run:true` previews isolated state | supported (**source-verified**) | source-verified |
| Field existence | handler: `fieldId === ''` → `VALIDATION_ERROR`; unknown id → `VALIDATION_ERROR` `field does not exist` | fails closed (**source-verified**) | source-verified |
| Already tiled | handler: `field.drainage?.tileInstalled === true` → `VALIDATION_ERROR` | repeat install refused (**source-verified**) | source-verified |
| Frozen ground | handler: `field.soil.temperatureC <= 0` → `VALIDATION_ERROR` | fails closed (**source-verified**) | source-verified |
| Geometry bounds | `waterwayFraction`/`wetSpotFraction` checked finite in `[0,1]`; defaults from `derivedDrainageGeometry({slopePct, soilClass})` | bounded (**source-verified**) | source-verified |
| Design bounds | `spacingM`/`depthM`/`drainageCoefficientMmPerDay` finite, then `validateTileSystem(system)` against `TILE_DESIGN_BOUNDS` (`spacingM [5,60]`, `depthM [0.3,3]`, coefficient `[1,50]`); `installCostCentsPerAcre` is always `DEFAULT_TILE_SYSTEM` and never caller-settable | out-of-band rejected, no state/ledger write (**source-verified**) | source-verified |
| Engine mutation | `installTile(priorDrainage, system, geometry)` sets `tileInstalled:true`, copies `tile: {...system}`, ensures `waterwayCondition ?? 1` | persisted on `field.drainage` (**source-verified**) | source-verified |
| Cost | `tileInstallationCostCents(field.acres, system)` = `Math.round(acres × system.installCostCentsPerAcre)`; `installCostCentsPerAcre` fixed at 95,000 (`DEFAULT_TILE_SYSTEM`) | catalog-derived (**source-verified**) | source-verified |
| Cash gate | `state.finance.cashCents < costCents` → `INSUFFICIENT_CASH` with `enablingTool: 'borrow_operating_line'` | fail closed before ledger posting (**source-verified**) | source-verified |
| Ledger | `postLedgerEntry(ledger, clock, 'Tile installation', debit structures, credit cash)`; `finance.cashCents = cashCents − costCents` | one posting; capital account (**source-verified**) | source-verified |
| Persisted install year | `installYearIndex: state.clock.yearIndex` on the candidate drainage | feeds age-aware blowout probability (**source-verified**) | source-verified |
| Invariants | `assertDrainageState` bounds fractions, design, condition, trafficability gain; `assertInfrastructureState` for the asset inventory | verified in `assertStateInvariants` hub (**source-verified**) | source-verified |
| Observation | `get_field_status` publishes `tileInstalled`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `drainage`; observation `projectFieldBlocks` publishes the same drainage fields (`observe-views.ts`) | visible (**source-verified**) | source-verified |
| NAV | `scoring.ts#fieldTileValueCents` = `round(installCostCentsPerAcre × acres × condition × effective/design)`, added into `structures` | cash→asset at install (NAV-neutral at condition 1) (**source-verified**) | source-verified |
| Alternative path | `hire_contractor service='tiling'` → `coop-system.ts#contractorTileInstallEffect` installs `DEFAULT_TILE_SYSTEM`; charged at `BASE_RATE_CENTS.tiling` (12,000 c/ac) via `contractorRate`, not 95,000 c/ac | TD-03 (**source-verified**) | source-verified |

## Trace

1. **Registry → provider.** `fieldWorkToolEntries` is spread into `orderedTools`; `TOOL_REGISTRY`
   sorts by order, wraps `field_work` entries with `withDryRunEntries`, builds a canonical closed
   `inputSchema`, and `providerVisibleTools()` admits it (`isAgentAdmitted`). `exportToolSchemas()`
   emits it. (**source-verified**)
2. **Admission.** `availableToolsForState(state, phase)` filters by phase (`M/A/E`), agent
   admission, prerequisite (none) and the state predicates (none for this tool). (**source-verified**)
3. **Boundary.** `invokeTool` → phase check → `normalizeToolArgKeys` → `validateToolArgs`
   (AJV + ignored-arg policy) → `tool.invoke` inside a `try` that converts handler throws to
   classified codes. (**source-verified**)
4. **Handler.** Reads `fieldId`, finds the field, refuses already-tiled/frozen, checks geometry
   and design bounds, builds `installedDrainage`, computes `costCents`, refuses on cash, posts
   the ledger, then swaps `field.drainage` in one state return. (**source-verified**)
5. **Engine → invariants.** `installTile` mutates only the drainage record; the next tick's
   `assertSummaryInvariants`/`assertStateInvariants` runs `assertDrainageState`. (**source-verified**)
6. **Observation → NAV.** `get_field_status` and the observation projection read the same
   persisted drainage; `fieldTileValueCents` prices the capital in NAV. (**source-verified**)

## Findings touching this stage

- **TD-03 (High)** — `install_tile` charges 95,000 c/ac while `hire_contractor service=tiling`
   charges the contractor quote (12,000 c/ac base, `contractorRate` up to the ceiling) for the
   same `DEFAULT_TILE_SYSTEM`, and the contractor path drops geometry and `installYearIndex`
  (**source-verified**).
- **TD-04 (Medium)** — the design coefficient (1–50 mm/day) is a caller choice at a flat
  per-acre price, so 50 mm/day costs the same as 12 mm/day (**source-verified**).
- **TD-01 (Medium)** — installation correctly capitalizes to `structures`; the *repair* posting
   is also capitalized (see 04-failure).
- **TD-10 (Low)** — the fallback `repair_tile` key table still advertises `repairCostCents`
   (see 04-failure).

## Status

- Evidence class: **source-verified** only
- Runtime probe: not performed
- Outcome: installation path is exposed and executable; economics are inconsistent (TD-03/TD-04).

