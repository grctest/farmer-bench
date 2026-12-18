# Verification — custom-hire operator audit

> **Audit configuration (this artifact).** `rulesetId = realism_v1` · opening scenario `standard` (`CANONICAL_OPENING_ID`) · horizon 365 days / 1,460 ticks · **seed: none executed** in this source-only audit (fixed settings fallback `'1'` for any follow-up run). No tests, full check chain, fixed-seed dispatcher probe or live model provider were run.

## Method

1. Read every non-test Markdown file directly under `lat.md/` plus root `README.md` and `CHANGELOG.md`, with emphasis on `enterprise-economics.md`, `machinery-labor.md`, `community-welfare.md`, `scheduler.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `tools.md`, `lat.md` and `provenance-integrity.md`. `plans/` and `deferred/` were not read.
2. Adopted the persona and traced the seven stage loops from the public tool surface back through registration/availability, dispatcher validation, handler, engine mutation, scheduler/Night caller, persisted state/invariants, observation, ledger/NAV and idempotency.
3. Re-derived every claim from current source before consulting the prior stage docs in the target folder; the prior docs and the prompt's "Current implementation notes" were treated as **historical** leads only.
4. Labelled each material claim **source-verified**, **committed-artifact**, **runtime-probed** (none) or **historical**. No runtime success is claimed. Static arithmetic is used only to prove impossibilities/envelopes (e.g. a field id that can never match `neighbour:<id>`; an ancillary cap sum that can be booked twice).

## What was verified (source-verified)

- **Registry/dispatcher/schema path:** `TOOL_REGISTRY` (registry.ts 844–905), `TOOL_BY_NAME` duplicate guard (908+), `providerVisibleTools` (968–970), `availableToolsForState` (1054+), `exportToolSchemas` (1157+), `validateToolArgs` (tool-validation.ts 252–327), `normalizeToolArgKeys` (registry-types.ts 354), `invokeToolCore` (dispatcher.ts 1084, normalization at 1361–1362). All 16 stage tool names were grepped and found registered **exactly once** across `src/farmbench/tools/**`.
- **Published custom-work economics:** `custom-job-market.ts#publishedCustomJobOffers` (218–272), `#quoteCustomJob` (285–318), `#acceptCustomJob` (325–543), `#customJobOwnerHours` (205–211), `#customJobFieldEffect` (133–198), `#FIELD_SERVICE_CONTRACTOR` (99–103), `#customJobStanding` (106–130). Confirmed neighbour-authored terms, unconditional owner-hour checks, per-offer idempotency, per-call rather than cumulative phase cap, separate season ledger, liability posted as a second cash leg, unreachable field binding, fixed seed `'farmbench'`.
- **Ancillary compatibility path:** `ancillary-income.ts#phaseAncillaryCapCents` (41), `#cappedAncillaryIncomeCents` (67), `#ancillaryDominanceGuard` (183), `#customWorkMarginCents` (128), `#customWorkLateLiabilityCents` (148), `#customWorkStandingHit` (165); `tools/registry/finance.ts#post_custom_offer` (2705), `#record_ancillary_income` (2758), `#completedHarvestWorkEvidence` (196). Confirmed divergent evidence gates, caps, costs, standing targets and the free licence grant.
- **Contractor capacity and settlement:** `contractor-capacity.ts#contractorWeekQuote` (323), `#bookContractor` (363), `#cancellationPenaltyFromCostCents` (496), `#contractorAllocationFactor` (522); `coop-system.ts#settleDueContractorBookings` (1138), `#settleBookingForfeiture` (740), `#contractorBookingWorkOrder` (854). `grep` for `settleDueContractorBookings` found exactly two live call sites: its definition and `labor-system.ts` line 550 (`runNightDomainPasses`, itself called at 1174). Future bookings charge/execute/defer/expire at Night; immediate hires append no `contractor_booking`, so they do not draw down the pool.
- **Fleet and shop execution:** `equipment-acquisition.ts#buyMachine` (48), `#machineTierAllowedFor` (33), `#leaseMachineCostCents` (102); `machinery-system.ts#createMachinerySystem` (258), Night `runScheduledMaintenance` (2680, called 673), `completeReadyRepairs` (1049, called 269), `applyDeliveryNotices` (2233, called 687); `machinery.ts#applyMachineWear` (265), `#machineFuelBurnL` (1552), `COLD_WEAR_MULTIPLIER` (167); `shop.ts#orderParts` (179), `#openRepairJob` (308), `#completeRepairJob` (426), `#upgradeShopBayHours` (138); `scheduler/capacity.ts#capacityResourcesForState`. Maintenance does execute at Night with the quoted charge; direct repair resumes paused orders via `repairResumeWorkOrderIds`; shop repair does not.
- **Standing and observation:** `reputation.ts#adjustReputation` (196), `#reputationPriceMultiplier` (103), `#reputationTermsMultiplier` (109), `#recordSaleReputation` (252), `#regulatorStandingView` (492); `community.ts#adjustNeighbourStanding` (550), `#postCustomWorkStanding` (749), `#waterSetbackGate` (916); `finance.ts#applyCustomWorkStandingHit` (202), `#recordCustomWorkSale` (247), `#customWorkCompletionKey` (229), `#isCustomWorkSettled` (237). A `grep` for the price/terms multipliers found **no** custom-job caller. `observe.ts#buildObservation` publishes a `customHire` slice (type at 2425) assembled in `observe-views.ts` 1833–1854 from posted offers only; neighbour offers and accepted jobs are absent.
- **Implementation-note symbols:** `COLD_WEAR_MULTIPLIER`, `waterSetbackGate` and `regulatorStandingView` all exist and have live callers; the first two are not load-bearing for this persona, the third is observed via `observe-views.ts` 6055.
- **Opening economics:** `scenario.ts#STARTING_LEASE_ANNUAL_RENT_FACTOR = 0.12` (88, applied 555–561) and `catalog/data/parcels.json` `home_place_40 annual_rent_cents_per_acre = 22500` (line 14) → 108,000¢ opening annual rent; `catalog/data/community/neighbours.json` → two `farm` and one `coop` neighbour → three one-shot offers (8,000 + 13,500 + 20,000 = 41,500¢ gross).

## What was NOT verified

- **Runtime behaviour:** no fixed-seed 365-day dispatcher probe was run (operator explicitly forbade tests and did not authorize a probe). It is therefore **not verified** that any described call succeeds at runtime, that a full season reaches terminal state without harness faults, or that a second job cycle works dynamically. Claims of unreachability/impossibility are static symbol/identifier proofs, not runtime observations.
- **Profitability:** no terminal ledger, NAV breakdown, invariant report or score was produced. Generic reference profitability (committed artifact in `lat.md/validity-evidence.md`) is neither proof nor disproof for this persona.
- **Economic viability of a full year:** source arithmetic shows neighbour-authored demand (41,500¢ gross) cannot cover opening lease rent (108,000¢), and the ancillary cap can be booked through two independent ledgers; the exact terminal cash/NAV is not computed.
- **Test suite / check chain / lint / typecheck:** none were run, per instruction. No source, test, catalog, config or `lat.md/` file was modified.
- **Live model provider:** not invoked.

## Evidence class inventory

| Class | Used for |
| --- | --- |
| **source-verified** | All stage gate verdicts, evidence matrices, traces and all 14 active findings; the two resolved items. |
| **committed-artifact** | Opening neighbour/parcel catalog entries and the documented reference-year profitability figure (cited only as absence of contrary persona evidence). |
| **runtime-probed** | None. |
| **historical** | Prior stage docs in the target folder and the prompt's "Current implementation notes" (F26-01/F26-02), each re-derived before inclusion in "Resolved since prior audit". |

## Confirmed findings carried into `findings-and-fixes.md`

2 Critical (CH-01, CH-02), 4 High (CH-03, CH-04, CH-05, CH-06), 6 Medium (CH-07–CH-12), 2 Low (CH-14/F26-02, CH-15). Two prior items are resolved and are recorded in the "Resolved since prior audit" subsection rather than as active findings.
