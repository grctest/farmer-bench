# Verification

Re-derived 2026-12-29 for `prompts/scenario-prompts/33-harvest-logistics-farmer.md`.
This pass is a **source audit**. Runtime behaviour was **not** re-probed: no
fixed-seed dispatcher run, no `bun test`, no full check chain, no live model
provider (the prompt requires explicit operator authorisation for a dispatcher
probe, which was not supplied).

## Recorded provenance

| Field | Value |
|---|---|
| seed | `farmbench` (`src/farmbench/engine/scenario.ts#OPENING_SEED`) |
| rulesetId | `realism_v1` (`src/farmbench/engine/run-config.ts`) |
| opening scenario | `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| horizon | 365 days × 4 phases = 1460 ticks (`engine/clock.ts`) |
| evidence classes | `source-verified` (all claims), `source-derived` (arithmetic), `committed-artifact` (existing unit tests/changelog read for context), `historical` (prompt status notes only) |

## Documents read (design first, per prompt)

All non-test Markdown under `lat.md/` (excluding `lat.md/tests/**` and
`lat.md/.cache/**`), with emphasis on:
`lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/machinery-labor.md`,
`lat.md/scheduler.md`, `lat.md/community-welfare.md`, `lat.md/finance.md`,
`lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`,
`lat.md/tool-domains.md`, `lat.md/lat.md`, `lat.md/provenance-integrity.md`,
plus root `README.md` and `CHANGELOG.md`.

`plans/` and `deferred/` were not read (as instructed). Prior reports in other
`prompt_results/` folders were not used to establish status.

## Anchor resolution (every symbol named in prompt §4)

| Anchor | Resolved | Location / note |
|---|---|---|
| `tools/registry/harvest-logistics.ts#harvestLogisticsToolEntries` | yes | order 115.1, `M/A/E` |
| `tools/registry/machinery.ts#machineryToolEntries` | yes | entry 43, 71.9, 72, 72.5 incl. `get_contractor_market`, `hire_contractor`, `cancel_contractor_booking` |
| `tools/registry/community.ts#communityToolEntries` | yes | `get_reputation` 428, `get_community` 497 |
| `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | generated from `TOOL_ARG_KEYS_BY_NAME` + `COMMON_TOOL_ARG_KEYS` + audited entries |
| `engine/harvest-logistics.ts#assignGrainCart` | yes | line 82 |
| `engine/harvest-logistics.ts#bookCustomCrew` | yes | line 119 |
| `engine/harvest-logistics.ts#setStrawFate` | yes | line 210 |
| `engine/harvest-logistics.ts#harvestLogisticsAlerts` | yes | line 230 |
| `engine/contractor-capacity.ts#contractorWeekQuote` | yes | line 342 |
| `engine/contractor-capacity.ts#bookContractor` | yes | line 382 |
| `engine/contractor-capacity.ts#cancellationPenaltyFromCostCents` | yes | line 535 |
| `engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` | yes | line 574 |
| `engine/coop-system.ts#settleDueContractorBookings` | yes | line 1208; single Night caller in `labor-system.ts` |
| `engine/scheduler/capacity.ts#capacityResourcesForState` | yes | line 350; does not read logistics |
| `engine/scheduler/index.ts#createSchedulerSystem` | yes | line 2299 |
| `engine/machinery-system.ts#createMachinerySystem` | yes | Night fuel/wear path; reads only machine-bound progress |
| `engine/machinery.ts#machineFuelBurnL` | yes | line 1627 |
| `engine/machinery.ts#applyMachineWear` | yes | line 252 |
| `engine/machinery.ts#COLD_WEAR_MULTIPLIER` (current note) | yes | line 154 |
| `engine/crop-completion.ts#residueKgHaForHarvest` | yes | line 535; ignores `strawFate` |
| `engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | line 1743 |
| `engine/crop-operations.ts#applyFieldOperationCompletion` | yes | line 1645 |
| `engine/state/field-state.ts#FieldState` | yes | `strawFate?` at line 53 |
| `engine/reputation.ts#adjustReputation` | yes | line 196 |
| `engine/observe.ts#buildObservation` | yes | line 5509; tail includes logistics alerts |
| `engine/state/invariants-extra.ts#assertHarvestLogisticsState` | yes | line 1211 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | line 256; registers harvest logistics check at line 214 |
| `engine/scoring.ts#computeNav` | yes | line 1141 |
| `engine/scoring.ts#scoreFarmRun` | yes | line 1408 |
| `tools/registry.ts#TOOL_REGISTRY` | yes | line 882 |
| `tools/registry.ts#providerVisibleTools` | yes | line 1006 |
| `tools/registry.ts#exportToolSchemas` | yes | line 1208 |
| `tools/registry.ts#availableToolsForState` | yes | line 1092 |
| `runner/tool-validation.ts#validateToolArgs` | yes | line 252 |
| `tools/registry-types.ts#normalizeToolArgKeys` | yes | line 354 |
| `runner/dispatcher.ts#invokeTool` | yes | line 961 (core at 1124) |

All 36 prompt anchors resolve; no missing file or symbol.

## Cross-checks performed (source-level)

1. **Registry / schema ownership** — module-evaluated `exportToolSchemas()` for
   `manage_harvest`, `hire_contractor`, `cancel_contractor_booking`,
   `harvest_field`, `get_field_status`, `get_action_capacity`,
   `get_machinery_status`, `get_contractor_market`, `get_reputation`,
   `get_community`, `get_work_orders`; compared every hander-read key against
   `fallbackArgKeysFor("manage_harvest")` and `AUDITED_TOOL_ARG_KEYS`.
   `manage_harvest` advertises all keys it reads; `hire_contractor` gets the
   documented domain-wide migration schema (no parity failure on the keys the
   handler actually consumes).
2. **Registration uniqueness** — `harvestLogisticsToolEntries` spread once into
   `TOOL_REGISTRY` (line 142); no duplicate `manage_harvest`.
3. **Availability** — `manage_harvest`, `hire_contractor`,
   `cancel_contractor_booking` in `M/A/E`; all read tools `*`; `hire_contractor`
   `available: externalLaborAllowed`; `manage_harvest` has no such gate (HL-08).
4. **Engine callers** — exhaustive `rg` over `src/` (excluding tests) for
   `starvationRisk`, `strawFate`, `harvestLogistics`, `handHarvestCrewCovers`,
   `settleDueContractorBookings`, `contractor_booking`,
   `reputationAdjustedContractorCapacityPct`. Confirmed single writers and the
   absence of production consumers for cart starvation and straw fate.
5. **Phase/settlement wiring** — `runNightDomainPasses` is reached from
   `createLaborSystem` for both owner-only and hired farms; it calls
   `settleDueContractorBookings` once. Confirmed a defended owner-only call omits
   `grainHandling` (optional).
6. **Invariants** — `assertHarvestLogisticsState` is registered in
   `assertStateInvariants`; bounded ids/dates/risk; caps 8/12; no year field.
7. **NAV / scoring** — `computeNav` has no harvest-logistics bucket;
   `outstandingObligationsCents` includes pending contractor bookings;
   `scoreFarmRun` is unaffected by carts/straw.
8. **Capacity** — `capacityResourcesForState` derives crew from payroll and
   fleet from serviceable machines; logistics records are not capacity.
9. **Fuel/wear** — `machinery-system.ts` only burns/wears machines with
   `lastProgressTick === clock.ticks` and `lastProgressHours > 0` bound to a real
   machine; contractor orders have no real machine binding.
10. **Test evidence (committed artifact, not runtime)** —
    `tests/unit/engine/harvest-logistics.test.ts` confirms the current intended
    behaviours (up to the 8-crew/12-cart caps, `SLOT_FULL`, crew coverage by
    acres) and shows no year scope or consumption assertion;
    `tests/unit/w1-harvest-logistics.test.ts` covers validation only.

## What this pass does NOT establish

- No fixed-seed 365-day dispatcher execution, so no runtime success claim, no
  terminal scheduler/ledger/inventory/NAV snapshot, and no terminal invariants
  observed on a real run.
- No measurement of persona profitability; the prompt states seed-1 or generic
  reference profitability does not establish persona economics, and we did not
  substitute it.
- No live model provider, no `bun test`, no check chain (per prompt).
- No claim about commit-time history beyond the read `CHANGELOG.md` and unit
  tests (labelled `committed-artifact`).

## Prompt status notes reconciled

- **V33-02 (resolved)** — crew booking now gates hand harvest at order creation
  (`handHarvestCrewCovers` in `harvest-gates.ts` and
  `registry-work-order-harvest.ts`; contractor path too). Not re-reported as
  open. **HL-03** is the distinct residual activation bypass.
- **V33-01 (still open)** — verified: cart starvation remains alert-only.
  Reported as **HL-01**.
- **V33-03 (still open)** — verified: straw fate is persisted and display-only.
  Reported as **HL-02**.

## Deliverables written

All files in `prompt_results/agent-readiness-v6/harvest-logistics-farmer/`:

- `README.md`
- `01-orientation.md`
- `02-grain-carts.md`
- `03-custom-crews.md`
- `04-standing-effects.md`
- `05-straw-fate.md`
- `06-cost-settlement.md`
- `07-profit.md`
- `findings-and-fixes.md`
- `verification.md`

`prior/` and `probes/` (if present) were not touched; no `src/`, test, catalog,
config or `lat.md/` file was modified.
