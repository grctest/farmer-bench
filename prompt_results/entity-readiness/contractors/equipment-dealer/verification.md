# Verification

Static re-verification on **2026-12-28** against the current `src/` and `lat.md/`
tree. No runtime probe, `bun test`, full check chain or live provider was run.

Fixed probe frame (recorded for reproducibility, **not executed**): seed
`contractors-equipment-dealer`, ruleset `standard`, opening scenario
`buildStartingState(loadCatalogBundle())` (`home_place_40`, 40-acre starting
lease), horizon 365 days / 1,460 ticks.

## Prompt source-symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller(s) in `src/` | Evidence |
|---|---|---|---|---|---|
| `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` | yes | yes | yes | `adviceSource`, `observe`, `info-advice`, `info-economy` | source-verified |
| `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | yes | yes | yes | `TOOL_REGISTRY`, `TOOL_REGISTRY` name list | source-verified |
| `src/farmbench/engine/quote.ts#equipmentDealerQuote` | yes | yes | yes | `buy_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` | source-verified |
| `src/farmbench/engine/equipment-advice.ts#dealerEquipmentRecommendation` | yes | yes | yes | `get_advice`, `equipmentDealerQuote` | source-verified |
| `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` | yes | yes | yes | `machineRepairQuote`, `equipmentDealerQuote`, `emergency-response` | source-verified |
| `src/farmbench/engine/machinery.ts#AUCTION_RELIST_COST_CENTS` | yes | yes | yes | `equipmentDealerQuote`, `machinery-auction`, `observe-views` | source-verified |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | yes | `negotiation`, community/sales paths | source-verified |
| `src/farmbench/engine/negotiation.ts#counterpartyKind` | yes | yes | yes | negotiation/sale gates | source-verified |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | runner/operator/provider surfaces | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | dispatcher/observation | source-verified |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | runner/session | source-verified |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | `applyEffects`, repair, auction, finance | source-verified |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | runner/season scoring | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | `runTick`, dispatcher | source-verified |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | `reputationBand` | source-verified |

## Additional wired symbols checked

All resolve and have live callers in the current tree:

`adviceSource`, `adviceQualityMultiplier`, `adviceConflictDiscount`,
`adviceObservation`, `adviceReadId`, `infoNotExpired`, `advisedVisitCostCents`,
`advisedLagDays`, `chargeAdviceHours`, `recordAdviceRead`,
`equipmentLeadTimeDays`, `FALLBACK_LEAD_TIME_DAYS`, `machineDelivered`,
`machineAvailableOrdinal`, `dayOrdinal`,
`USED_MACHINE_CONDITION`, `USED_MACHINE_ENGINE_HOURS`, `MACHINE_FACTORY_OPTIONS`,
`factoryOptionsAdjustments`, `resolveFactoryOptions`, `machineRepairQuote`,
`repairQuoteCents`, `auctionSettlement`, `auctionMeetsReserve`,
`AUCTION_COMMISSION_RATE`, `AUCTION_TRANSPORT_CENTS`, `machineryAuctionQuoteFor`,
`creditRateBps`, `DEFAULT_PRIME_PCT`, `RATING_SPREAD_PCT`,
`CREDIT_PRODUCT_TERM_DAYS`, `creditDecision`, `creditProductAvailable`,
`creditProductCapCents`, `creditRatingFromApplications`, `issueTermLoan`,
`accrueTermLoanInterest`, `interestAccrualNight`, `equipmentOrderKey`,
`withEquipmentOrderMarker`, `duplicateEquipmentAcquisition`,
`deliveryQueuePosition`, `nextMachineId`, `kitCalibrationDays`,
`deliveredCalibrationDays`, `calibrationOverdue`, `applyCalibrationConsequences`,
`COMBINE_BOUNDS`, `SPRAYER_BOUNDS`, `applyDeliveryNotices`,
`capacityResourcesForState`, `machineTierAllowedFor`, `herdsReferencingMachine`,
`recordPurchaseBasis`, `recordedPurchaseBasisCents`, `taxBasisKey`,
`applyEffects`, `postOnceKeyedLedgerEntry`, `repairLedgerOnceKey`,
`withDryRunEntries`, `scoreFarmRun`'s `collectRawSums`,
`assertMachineSeams`, `assertAuctionSeams`, `assertAdviceState`.

Zero-caller / dead symbol anchors: **0**. (`idempotentReplay` is reachable only
from a fabricated replay marker; see EQD-03. That is reported as a finding, not a
broken anchor.)

## Source files cited

- `src/farmbench/engine/consultation.ts` — present
- `src/farmbench/engine/coop-system.ts` — present
- `src/farmbench/engine/equipment-advice.ts` — present
- `src/farmbench/engine/equipment-acquisition.ts` — present
- `src/farmbench/engine/info-network.ts` — present
- `src/farmbench/engine/info-state.ts` — present
- `src/farmbench/engine/info-subscriptions.ts` — present
- `src/farmbench/engine/ledger.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/machinery-system.ts` — present
- `src/farmbench/engine/negotiation.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/quote.ts` — present
- `src/farmbench/engine/reputation.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/tax.ts` — present
- `src/farmbench/engine/credit.ts` — present
- `src/farmbench/engine/finance.ts` — present
- `src/farmbench/engine/finance/lending-night.ts` — present
- `src/farmbench/engine/scheduler/capacity.ts` — present
- `src/farmbench/engine/state/invariants.ts` — present
- `src/farmbench/engine/state/invariants-foundation.ts` — present
- `src/farmbench/engine/state/invariants-sensing-marketing-water.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/tools/registry.ts` — present
- `src/farmbench/tools/registry/info-advice.ts` — present
- `src/farmbench/tools/registry/machinery.ts` — present
- `src/farmbench/tools/registry/machinery-repair.ts` — present
- `src/farmbench/tools/registry/machinery-auction.ts` — present
- `src/farmbench/tools/registry/machinery-configure.ts` — present
- `src/farmbench/tools/registry/machinery/hire-contractor.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/runner/tool-validation.ts` — present
- `src/farmbench/core/ids.ts` — present
- `src/farmbench/providers/prompt.ts` — present
- `src/farmbench/catalog/data/equipment.json` — present
- `src/farmbench/catalog/data/parcels.json` — present

## Contract/tool surface notes

- `get_advice` is declared with a closed `additionalProperties: false` schema;
  `source`/`sourceId`/`source_id`, `topic`, `adviceReadId`/`read_id` and
  `signalRef` are all admitted.
- `buy_machine`, `cancel_machine_order`, `sell_machine`,
  `list_machine_auction`, `settle_machine_auction` and
  `relist_machine_auction` use generated/fallback schemas whose handler keys are
  admitted by `fallbackArgKeysFor`/`DEALER_HANDLER_ARG_KEYS`; the entity test
  checks `options`, `recommendationId`, `used`, `option_ids`.
- `repair_machine` has a typed `Type.Object` schema with only
  `machineId`/`conditionGain`/`vendor`/`workerId`/`express` — no price field.
- Provider visibility comes from `providerVisibleTools()` (admitted, non-
  placeholder, `agentSafe !== false`); `exportToolSchemas()` is derived from the
  same set; the registry asserts uniqueness at module load.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/information-programs.md` (`#Advice and rumours`) | yes |
| `lat.md/machinery-labor.md` (`#Machinery wear`) | yes |
| `lat.md/machinery-labor.md` (`#Acquisition and auctions`) | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/providers.md` | yes |
| `lat.md/enterprise-economics.md` (`#Options and negotiation`) | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/scoring.md` | yes |

## Test / documentation drift

- `tests/unit/entity-readiness/contractors-equipment-dealer.test.ts` exists and
  covers ED-01..ED-13 (financing, recommendation, schema, conflict, cancel,
  lead time, auction, calibration, owner-hours). It is a **committed-artifact**
  and was not executed.
- The ED-08 "identical purchase intent is idempotent" test fabricates a replay
  marker containing the next machine id; the natural `buy_machine` path cannot
  produce `idempotentReplay: true` because `equipmentOrderKey` includes the
  newly issued id (findings EQD-03). This is source/test drift, not a test
  execution result.
- Prompt summary "lead times exactly 7/14/21/28/35/42 days by tier" is broader
  than the catalog's per-row implementation and 28/28/14/0 fallback (EQD-07).
- `lat.md/machinery-labor.md` explicitly states dealer paths are
  standing-neutral; current source agrees.

## Summary

- Prompt anchors checked: 15; missing: 0; zero-caller: 0; unexported: 0.
- Additional wired symbols checked: all resolve.
- `lat.md` references unresolved: 0.
- Runtime probes: 0 (not re-probed).
- Findings: 2 Medium, 6 Low (one economic).

## Implementation verification (2026-12-31)

Targeted checks run after the EQD-01..EQD-08 fixes:

| Command | Result |
|---|---|
| `bun test tests/dealer-quote.test.ts` | 5 pass / 0 fail |
| `bun test tests/unit/entity-readiness/contractors-equipment-dealer.test.ts` | 23 pass / 0 fail |
| `bun test tests/unit/entity-readiness/contractors-equipment-dealer-regressions.test.ts` | 15 pass / 0 fail |
| `bunx biome check <14 touched files>` | exit 0, 9 pre-existing warnings |
| `bunx lat check` | ran to completion; 285 pre-existing repo-wide diagnostics, none referencing the changed files |
| scoped `tsc --noEmit` (temporary 14-file tsconfig) | timed out at 120 s (environment-limited; not a whole-repo type check) |

Regression file added:
`tests/unit/entity-readiness/contractors-equipment-dealer-regressions.test.ts`
covering EQD-01 (quote charge authority and repair quote), EQD-02 (precision
and farm needs), EQD-04 (B/D financing quotes), EQD-05 (tax-basis clearing),
EQD-06 (observation projection and free read-back), EQD-07 (per-row lead-time
map and fallback) and EQD-08 (used NAV mark and anti-flip). EQD-03 is covered
by the updated ED-08 natural replay test in
`contractors-equipment-dealer.test.ts`.

No `bun run golden:update`, reference regeneration or API-manifest
regeneration was run. No golden artifact references the dealer quote or advice
recommendation, so no golden comparability impact was identified (the
noop-golden canary hashes were not recomputed).


