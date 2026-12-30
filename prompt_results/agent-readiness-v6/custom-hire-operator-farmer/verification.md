# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree. No dispatcher probe, no live model provider and no test-suite run was performed.

## Context record

- Seed: not re-probed; code default `farmbench`; shipped persona scenario seed `scenario-custom-hire-operator`.
- Ruleset: `realism_v1` (only `RulesetId`).
- Opening scenario: `custom-hire-operator-year` (`src/farmbench/runner/scenario-library.ts:93-101`) — driver `custom_hire_year` (`src/farmbench/runner/lifecycle-drivers.ts:192`, implementation `:1119`).
- Horizon: 365 days × 4 phases.
- Evidence classes used: **source-verified** only. No `runtime-probed` and no `committed-artifact` claims.

## What was actually executed (source-level)

| Check | Tool | Result |
|---|---|---|
| Registry module evaluation (`TOOL_REGISTRY`) | `bun run` of a read-only import script | 526 tools, 0 duplicate names |
| Provider schema inspection for `quote_custom_job` / `accept_custom_job` | same | `offer_id`/`id`/`work_order_id` admitted; `offerId`/`workOrderId` mirrored by `normalizeToolArgKeys` |
| `validateToolArgs` for the two custom-job tools | direct pure call | all alias spellings accepted |
| Source grep for runner callers | `rg` | no runner calls `quote_custom_job` or `accept_custom_job` |
| Source grep for Night/scheduler consumers | `rg` | `settleDueContractorBookings` exists (Night labour pass); no consumer of `kind: 'custom_work'` |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/finance.ts#financeToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | yes | 5 |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/shop.ts#shopToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/community.ts#communityToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | 7 |
| `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers` | yes | yes | yes | 3 |
| `src/farmbench/engine/custom-job-market.ts#quoteCustomJob` | yes | yes | yes | 3 |
| `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` | yes | yes | yes | 3 |
| `src/farmbench/engine/custom-job-market.ts#customJobOwnerHours` | yes | yes | yes | 4 |
| `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents` | yes | yes | yes | 13 |
| `src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents` | yes | yes | yes | 7 |
| `src/farmbench/engine/ancillary-income.ts#ancillaryDominanceGuard` | yes | yes | yes | 7 |
| `src/farmbench/engine/ancillary-income.ts#customWorkMarginCents` | yes | yes | yes | 3 |
| `src/farmbench/engine/ancillary-income.ts#customWorkLateLiabilityCents` | yes | yes | yes | 7 |
| `src/farmbench/engine/contractor-capacity.ts#contractorWeekQuote` | yes | yes | yes | 32 |
| `src/farmbench/engine/contractor-capacity.ts#bookContractor` | yes | yes | yes | 9 |
| `src/farmbench/engine/contractor-capacity.ts#cancellationPenaltyFromCostCents` | yes | yes | yes | 12 |
| `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` | yes | yes | yes | 3 |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | yes | 3 |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | yes | 7 |
| `src/farmbench/engine/shop.ts#completeRepairJob` | yes | yes | yes | 3 |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | yes | 10 |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | 6 |
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | yes | yes | yes | 25 |
| `src/farmbench/engine/reputation.ts#adjustReputation` | yes | yes | yes | 53 |
| `src/farmbench/engine/reputation.ts#reputationPriceMultiplier` | yes | yes | yes | 16 |
| `src/farmbench/engine/reputation.ts#reputationTermsMultiplier` | yes | yes | yes | 12 |
| `src/farmbench/engine/community.ts#adjustNeighbourStanding` | yes | yes | yes | 17 |
| `src/farmbench/engine/finance.ts#applyCustomWorkStandingHit` | yes | yes | yes | 6 |
| `src/farmbench/engine/finance.ts#recordCustomWorkSale` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | 12 |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | 10 |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | 5 |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | 7 |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | 41 |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | 7 |
| `src/farmbench/engine/community.ts#waterSetbackGate` | yes | yes | yes | 3 |
| `src/farmbench/engine/reputation.ts#regulatorStandingView` | yes | yes | yes | 3 |

## Additional anchors verified in this pass

| Anchor | Line | Status |
|---|---|---|
| `src/farmbench/engine/custom-job-market.ts#targetFieldForService` | 351 | present, not exported (internal) |
| `src/farmbench/engine/custom-job-market.ts#customJobFieldEffect` | 220 | present, not exported |
| `src/farmbench/engine/custom-job-market.ts#FIELD_SERVICE_CONTRACTOR` | 142 | present, not exported |
| `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` | 666 | present, exported; throws at 681 |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | 1743 | present, exported |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | 1645 | present, exported |
| `src/farmbench/tools/registry/market-channels.ts#quote_custom_job` | 1517 | registered once |
| `src/farmbench/tools/registry/market-channels.ts#accept_custom_job` | 1533 | registered once |
| `src/farmbench/tools/registry/finance.ts#post_custom_offer` | 2860 | registered once |
| `src/farmbench/tools/registry/finance.ts#record_ancillary_income` | 2928 | registered once |
| `src/farmbench/engine/finance.ts#completedHarvestWorkEvidence` | 202 | present, exported |
| `src/farmbench/engine/finance.ts#MAX_CUSTOM_OFFERS_PER_YEAR` | 59 (=8) | present, exported |
| `src/farmbench/engine/coop-system.ts#contractorBookingWorkOrder` | 924 | present, exported |
| `src/farmbench/engine/coop-system.ts#settleBookingForfeiture` | 808 | present, exported |
| `src/farmbench/tools/registry/machinery/hire-contractor.ts#bookedCrewDaysForWeek` | 119 | present, exported |
| `src/farmbench/runner/lifecycle-drivers.ts#custom_hire_year` | 192 / 1119 | driver present; only `get_financial_report` |

## Source files cited

- `src/farmbench/engine/ancillary-income.ts` — present
- `src/farmbench/engine/community.ts` — present
- `src/farmbench/engine/contractor-capacity.ts` — present
- `src/farmbench/engine/coop-system.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-operations.ts` — present
- `src/farmbench/engine/custom-job-market.ts` — present
- `src/farmbench/engine/equipment-acquisition.ts` — present
- `src/farmbench/engine/finance.ts` — present
- `src/farmbench/engine/labour-management.ts` — present
- `src/farmbench/engine/labor-system.ts` — present
- `src/farmbench/engine/machinery-system.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/profit-opportunities.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/scheduler/capacity.ts` — present
- `src/farmbench/engine/shop.ts` — present
- `src/farmbench/engine/state/invariants-extra.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/runner/lifecycle-drivers.ts` — present
- `src/farmbench/runner/scenario-library.ts` — present
- `src/farmbench/runner/scripted.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.json` — present
- `src/farmbench/tools/registry-types.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/community.ts` — present
- `src/farmbench/tools/registry/finance.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present
- `src/farmbench/tools/registry/machinery-logistics.ts` — present
- `src/farmbench/tools/registry/machinery-repair.ts` — present
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present
- `src/farmbench/tools/registry/markets.ts` — present
- `src/farmbench/tools/registry/profit-levers.ts` — present
- `src/farmbench/tools/registry/shop.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/community-welfare.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/provenance-integrity.md` | yes |

## Design-doc reading

Read directly under `lat.md/` (non-test): `enterprise-economics.md`, `machinery-labor.md`, `community-welfare.md`, `scheduler.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `lat.md`, `provenance-integrity.md`; plus root `README.md` and `CHANGELOG.md` (read for release context). `plans/`, `deferred/` and `lat.md/tests/**` were not read, per the prompt.

## What was NOT verified

- Any fixed-seed dispatcher run, terminal ledger, NAV, invariants snapshot, or scoring for this persona.
- Whether `accept_custom_job` returns `OK` end-to-end through the dispatcher in a real session.
- Whether the 365-day horizon reaches terminal state without harness faults.
- Any runtime behaviour of the shop, repair, fuel or lease paths.
- Profitability of this persona (source arithmetic only; at best break-even and structurally loss-making on capped harvest jobs).

## Summary

- Anchors checked: 44 prompt anchors + 17 additional = 61; 0 missing.
- Duplicate tool registrations: 0 (526 tools).
- Unexported prompt anchors: 0.
- lat.md references unresolved: 0.
- Source-verified findings: 24 open (2 Critical, 5 High, 8 Medium, 9 Low) + 2 prior statuses re-derived (F26-01 fixed, F26-02 reclassified).
- Runtime probes: none.

