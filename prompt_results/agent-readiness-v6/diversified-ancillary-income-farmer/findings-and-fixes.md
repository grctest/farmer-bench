# Findings and fixes

**Audit header:** seed `1` (designated) - ruleset `realism_v1` - opening `standard` -
horizon 365 days / 1,460 ticks - source-only, runtime **not re-probed**.

Severity definitions used: **Critical** - the documented action cannot be completed through
the public surface, or a harness crash/state corruption/money mint; **High** - a materially
wrong settlement, an exploitable or misleading capability, or a major compliance gap;
**Medium** - a partial mechanic, hidden state or material agent friction; **Low** - localized
schema/document/helper drift.

F18-01 is **historical**: the prompt's implementation notes say it is resolved (retirement now
discharges the decommission payable against `accounts_payable` with proceeds and a cash gate),
and current `src/farmbench/engine/diversified-enterprises.ts#retireDiversifiedEnterprise` matches
that. It is not re-reported.

---

## F18-02 - Critical - Non-crop policy enrollment cannot receive its required sum insured

**Evidence class:** source-verified.

**Where:** `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`
(`enroll_non_crop_policy`, order 32.1); schema narrowing in
`src/farmbench/tools/registry.ts#mutationToolArgKeys`; key inventory
`src/farmbench/tools/input-schema-fallbacks.json` (`"enroll_non_crop_policy"` includes
`sumInsuredCents`, `deductibleCents`, `carriedCents`).

**Detail:** the generated provider schema keeps only argument words named in the tool
description/name/action. The description names `policy_id`, the asset and the renewal day, but
never "sum insured" or "deductible", so `sumInsuredCents`, `deductibleCents` and `carriedCents`
are dropped from the provider-facing schema. The handler defaults `sumInsuredCents` to 0 and
returns `VALIDATION_ERROR` ("sum insured must be a positive whole-cent amount"). A native
tool caller therefore cannot enroll any non-crop policy, and the agritourism gate above 20
heads (`src/farmbench/engine/programs.ts#nonCropCoverageForAgritourism`) can never be
satisfied. Text-channel callers can still pass the key because the dispatch schema
(`validationInputSchema`) is the broad domain vocabulary, which is exactly the surface split
this audit must report.

**Exact fix:** add `sumInsuredCents`, `deductibleCents` and `carriedCents` to
`src/farmbench/tools/input-schema-fallbacks.ts#CROSSFIX_HANDLER_ARG_KEYS` for
`enroll_non_crop_policy` (and, for parity, name the sum insured and deductible in the tool
description in `insurance.ts#insuranceToolEntries`). Do not loosen the handler's validation.

**Regression scenarios:**
- Positive: `exportToolSchemas()` for `enroll_non_crop_policy` contains `sumInsuredCents`; a
  native-shaped call `{policy_id: <machine id>, sumInsuredCents: 2_000_000, renewalDay: 365}`
  returns `OK`, and a 25-head `offer_agritourism` then returns `OK`.
- Negative: `{policy_id: 'UNKNOWN', sumInsuredCents: 1}` still returns `UNKNOWN_ID` and posts
  nothing; `sumInsuredCents: 0` still returns `VALIDATION_ERROR`; an unknown policy id cannot
  authorize a large event.

---

## F18-03 - High - `get_non_crop_insurance` cannot name a policy

**Evidence class:** source-verified + committed-artifact.

**Where:** `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`
(`get_non_crop_insurance`, order 32); `src/farmbench/tools/registry.ts#readToolArgKeys`.

**Detail:** the handler requires `policyId`, but the description never names a policy id, so the
read narrowing drops `policyId`/`policy_id`. The call resolves `''` and returns
`UNKNOWN_POLICY` for a native caller. The committed tool shard shows the same absence.

**Exact fix:** add `policyId` to `CROSSFIX_HANDLER_ARG_KEYS` for `get_non_crop_insurance` (or
state "policy id" in its description).

**Regression scenarios:**
- Positive: the exported schema contains `policyId`; a call with a persisted policy id returns
  `OK` with `premiumCents`, `payoutCents`, `policyActive`, `requiredCents` and
  `coinsurancePct`.
- Negative: an unknown id still returns `UNKNOWN_POLICY`; no cash or state changes on either
  branch.

---

## F18-04 - High - Agritourism headcount is not expressible from the provider schema

**Evidence class:** source-verified + committed-artifact.

**Where:** `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`
(`offer_agritourism`, order 130); `registry.ts#mutationToolArgKeys`;
`docs/reference/tools/markets-17.json`.

**Detail:** `heads` is a handler argument and is present in `TOOL_ARG_KEYS_BY_NAME`, but the
description says "daily headcount", not "heads", so the key is dropped. Every native call hosts
the default `heads: 1`. Consequences: the per-offering maxima, the 80-head daily cap, the
8-owner-hour cap and the >20-head insurance gate are unreachable natively; revenue is
understated by the headcount factor.

**Exact fix:** add `heads` to `CROSSFIX_HANDLER_ARG_KEYS` for `offer_agritourism` (or name
"heads" explicitly in the description), and consider a `REQUIRED_TOOL_ARGS` alternative for
`offeringId`.

**Regression scenarios:**
- Positive: the exported schema contains `heads` (numeric, min 1); a native-shaped
  `{offering_id: 'u_pick', heads: 60}` records an event with `heads: 60` and the full
  standing-scaled gross.
- Negative: `heads: 61` for u-pick still returns `CAPACITY_EXCEEDED`; `heads: 0` is refused;
  two u-pick events that together exceed 80 heads are refused.

---

## F18-05 - High - Late custom work is charged twice in cash

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` (ledger entries block).

**Detail:** with `netCents = revenueCents - liabilityCents`, the entries are:
`cash debit netCents`, `custom_work credit netCents`, `losses debit liabilityCents`,
`cash credit liabilityCents`. Cash moves by `netCents - liabilityCents`, i.e.
`revenue - 2*liability`, while the result returns `netCents`. Worked example: 8,000c gross,
6,000c phase cap, 2,800c liability -> reported net 3,200c, realized cash +400c. When
`netCents` is 0, cash falls by the full liability while the result reports 0.

**Exact fix:** post the income and liability on one balanced basis, for example
`cash debit netCents`, `custom_work credit revenueCents`, `losses debit liabilityCents`
(= net + liability), or keep the two postings but credit `custom_work` the full capped gross.

**Regression scenarios:**
- Positive: for a job with `daysLate: 2`, `settled.state.finance.cashCents - before` equals
  the returned `netCents` exactly, and the ledger entry's debits equal its credits.
- Negative: an on-time job is unchanged (cash delta = gross); a repeat accept still returns
  `ALREADY_ACCEPTED` (after F18-06) with no cash change.

---

## F18-06 - High - `ALREADY_ACCEPTED` is an unregistered code and becomes a harness error

**Evidence class:** source-verified + committed-artifact.

**Where:** `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` returns
`code: 'ALREADY_ACCEPTED'`; `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` does not
contain it; `src/farmbench/runner/dispatcher.ts#invokeToolCore` rejects an unknown handler code
with `HARNESS_ERROR` and records it in `session.harnessErrors`.
`tests/unit/w4-inputs.test.ts` asserts `ALREADY_ACCEPTED` from the engine, so the engine and
dispatcher vocabularies disagree.

**Detail:** retrying an acceptance is ordinary agent behaviour (ambiguous envelope, replay,
double plan). It is currently classified as a harness fault, which can make an attempt
non-rankable.

**Exact fix:** register `ALREADY_ACCEPTED` in `tool-codes.ts#TOOL_RESULT_CODES` and
`#DOMAIN_REJECTION_CODES` (status `rejected`), or change the engine to return an existing
registered precondition code and update the test.

**Regression scenarios:**
- Positive: a second `accept_custom_job` through the dispatcher returns
  `status: 'rejected'`, `code: 'ALREADY_ACCEPTED'`, `harness: false`, with no entry added to
  `session.harnessErrors`.
- Negative: an unknown offer still returns `NO_OFFER`; a first accept still pays once.

---

## F18-07 - High - The accept path's phase cap is per call, over caller-authored offers

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` (cap block);
`src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents`;
`src/farmbench/tools/registry/finance.ts` (`post_custom_offer`).

**Detail:** the accept path keeps no per-phase recorded total. Every call computes
`capped = min(phaseCap, gross)` and then `min(capped, seasonRemaining)`. A fresh offer id in
the same phase therefore receives the full phase cap again. `post_custom_offer` lets the same
caller author unlimited fresh `custom_offer:<id>:<rate>:<units>:<licence>` entries with any
positive safe-integer rate and units, so a single batch can drain the 4,000,000-cent season cap
(about 445 accepts at the 9,000-cent afternoon cap) in one phase. The record path, by contrast,
accumulates `recordedThisPhaseCents`.

**Exact fix:** persist one per-phase ancillary accumulator shared by both paths (see F18-09)
and clamp each settlement by `phaseCap - recordedThisPhase`. Also bound `post_custom_offer`
rate/units against a published table (or require the offer to be neighbour-authored).

**Regression scenarios:**
- Positive: after a 9,000c afternoon job, a second fresh offer in the same afternoon records
  0c (code `OK` with `recordedCents: 0`); the next phase allows 4,500c (evening).
- Negative: one offer still pays its published rate once; accepting the same offer twice does
  not pay twice.

---

## F18-08 - Medium - Late liability is caller-declared, not state-derived

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/custom-job-market.ts#acceptCustomJob`
(`options.daysLate`, `options.completed`); `src/farmbench/tools/registry/finance.ts`
(`record_ancillary_income`, `daysLate`/`completed`); offer deadlines in
`CustomJobOffer.deadlineDay/deadlineYearIndex` never read.

**Detail:** an agent can always omit `daysLate`/`completed` and be paid in full with no
standing hit, even after the published deadline. The provider schemas additionally drop
`daysLate`/`completed` for both tools, so a native caller cannot even declare them. The
penalty mechanic is effectively unreachable for a rational agent.

**Exact fix:** derive lateness from `deadlineDay`/`deadlineYearIndex` against the clock and
from the completed work order's completion day; ignore (echo in `ignoredArgs`) caller
`daysLate`/`completed`. For `record_ancillary_income`, stamp a deadline on the posted offer.

**Regression scenarios:**
- Positive: accepting an offer on `deadlineDay + 2` books `customWorkLateLiabilityCents(...)`
  and a standing hit without any caller argument.
- Negative: accepting on or before the deadline books zero liability; a failed job still
  books the 25% failure charge.

---

## F18-09 - Medium - Two independent ancillary season caps

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` (sums
`customJobMarket.settled`) versus `src/farmbench/tools/registry/finance.ts`
(`record_ancillary_income` sums `extendedSystems.ancillary.incomeCents`);
`src/farmbench/engine/ancillary-income.ts#SEASON_ANCILLARY_CAP_CENTS`;
`src/farmbench/engine/observe-views.ts` (`customHire.capCents` reads only the ancillary seam).

**Detail:** the published "season ceiling on all ancillary income combined" is enforced twice
and independently, so the real ceiling is 8,000,000c. The observation reports only the record
path's remaining cap, so an agent cannot see the other path's headroom.

**Exact fix:** route both settlements through one persisted season accumulator (the existing
`extendedSystems.ancillary` seam is the natural owner) and have the observation publish the
shared remaining cap.

**Regression scenarios:**
- Positive: after 3,000,000c through the record path, an accept-path job records at most
  1,000,000c.
- Negative: the cap resets once on the next crop year, never within a year.

---

## F18-10 - Medium - Same harvest evidence can pay twice in one day

**Evidence class:** source-verified.

**Where:** `src/farmbench/tools/registry/finance.ts` (`record_ancillary_income`, once-key
selection around `postingOnceKey`).

**Detail:** the completion marker is the absolute run day + 1. On a same-day repeat,
`settled` is true and `priorCompletionMarker === settlementMarker`, so the `ALREADY_SETTLED`
branch is skipped and `postingOnceKey` is `undefined` (not a late settlement and marker != 0).
A second posting goes through, bounded only by the remaining phase cap.

**Exact fix:** set `postingOnceKey = customCompletionKey` whenever `settled` is true (or refuse
any repeat for a settled evidence id regardless of day), and keep the phase accumulator clamp.

**Regression scenarios:**
- Positive: two identical `record_ancillary_income` calls with one completed harvest order in
  one phase: the second returns `ALREADY_SETTLED`, cash unchanged.
- Negative: a different completed harvest order the same day still settles; the next crop year
  resets the season seam once.

---

## F18-11 - Medium - Owner-hour conflict is skipped when `ownerHours` is omitted

**Evidence class:** source-verified.

**Where:** `src/farmbench/tools/registry/finance.ts` (`record_ancillary_income`,
`ownerHours = numberArg(input, 'ownerHours', units + offFarmHours)` and the conditional
`(input['ownerHours'] !== undefined || offFarmHours > 0) && ownerHourConflict(...)`).

**Detail:** a posted offer with `units: 40` (40 derived owner hours) settles as long as the
agent omits `ownerHours`. `custom-job-market.ts#customJobOwnerHours` performs this check
unconditionally, so the two paths disagree.

**Exact fix:** run `ownerHourConflict(ownerHours, OWNER_ANCILLARY_HOURS_AVAILABLE)`
unconditionally after deriving `ownerHours`, mirroring `customJobOwnerHours`.

**Regression scenarios:**
- Positive: a posted offer with `units: 40` returns `CAPACITY_EXCEEDED` with
  `ownerHoursAvailable: 12`.
- Negative: a 2-unit offer settles; supplying `ownerHours: 100` is still refused.

---

## F18-12 - Medium - Conversion refuses only a whole-field crop stand

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (eligibility
checks); reverse guards in `perennial-blocks.ts`, `animal-enterprises.ts#fishPondFieldBuildBlock`,
`housing.ts`, `intercropping.ts`, `protected-cultivation.ts`, `transplants.ts`.

**Detail:** conversion accepts a field with a perennial block, zoned crop stands, a fish pond,
pasture acres, an active intercrop, a protected structure or a conservation easement. Each of
those creators refuses an energy field, so the exclusion is one-directional. A converted field
is then skipped by agronomy entirely, freezing the other enterprise while its NAV remains.

**Exact fix:** before quoting, refuse when `field.perennialBlock !== undefined`,
`field.zones?.some(z => z.cropStand !== undefined)`,
`fishPondForField(state, fieldId) !== undefined`, `(field.pastureAcres ?? 0) > 0`,
`field.intercrop !== undefined && field.intercrop.terminatedYearIndex === undefined`,
`field.protectedStructure !== undefined` or `field.enterpriseUse !== undefined`, each with an
`enablingTool` naming the removal tool (the same pattern as `FIELD_HAS_CROP`).

**Regression scenarios:**
- Positive: converting a field with a bearing perennial block returns `PRECONDITION_FAILED`
  with `enablingTool: 'remove_perennial_block'` and no cash or state change.
- Negative: a clean, stand-free field still converts; converting an already-converted field
  still returns `ALREADY_CONVERTED`.

---

## F18-13 - Medium - Energy contract pays a full season for a late installation

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`;
`#energySeasonSolarMjTotal`; `src/farmbench/tools/registry/diversification.ts`
(`settle_energy_contracts` sums `ENERGY_SETTLEMENT_DAYS` days).

**Detail:** `installedDay` is used only in the once-key, never to prorate generation. A site
converted on day 300 settles the same weather season as a day-1 site on day 365. The
contracted floor is likewise paid in full. This is not a positive-NAV exploit (the enterprise is
negative in-year), but it is a wrong annual settlement.

**Exact fix:** prorate the season sum to days `max(1, installedDay)..365` (and the wind mean
over the same window), or refuse settlement in the installation year and require a full
site-year.

**Regression scenarios:**
- Positive: convert on day 300, settle on day 365 with a fixed weather source: `kwhGenerated`
  is at most the 66-day share and lower than the day-1 site.
- Negative: a day-1 site's settlement is byte-identical to today's.

---

## F18-14 - Medium - Biogas pays on day 1 while status publishes day 365

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` versus
`src/farmbench/tools/registry/diversification.ts#get_enterprise_status`
(`digesterStatus.settlementDueDay: 365`).

**Detail:** there is no `clock.day` check in the digester settlement (the energy settlement has
one). An agent can build and settle on day 1, collecting the full annual contract before any
season has run, while the status tool says settlement is due day 365.

**Exact fix:** either add the same `clock.day < ENERGY_SETTLEMENT_DAYS -> NOT_DUE` gate (with
`settlementDueDay` in the data), or publish the actual any-day rule in `digesterStatus` and the
docs. One authority must win.

**Regression scenarios:**
- Positive (gate chosen): `settle_biogas_revenue` on day 1 returns `NOT_DUE` with
  `settlementDueDay: 365`; on day 365 it returns `OK` once.
- Negative: the second settlement in the same year still returns `ALREADY_SETTLED`.

---

## F18-15 - Medium - Digestate is stranded after digester retirement

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/diversified-enterprises.ts#applyDigestate` (requires
`collection(state).digesters.length > 0`); `#byproductSaleGate` (digestate `NOT_SELLABLE`);
`retireDiversifiedEnterprise` (does not clear or dispose digestate lots).

**Detail:** after `retire_enterprise {target:'digester'}`, digestate inventory remains an asset
in NAV that can neither be applied nor sold, until the run ends.

**Exact fix:** drop the installed-digester requirement from `applyDigestate` (the inventory lot
is the real input), or dispose remaining digestate at its book value during retirement with a
posted entry.

**Regression scenarios:**
- Positive: retire the digester with 1,000 kg digestate, then `apply_digestate` on a field
  still returns `OK` and adds N.
- Negative: with no digestate lot it still returns `INVENTORY_SHORT`; applying twice on one
  field/day still returns `ALREADY_APPLIED`.

---

## F18-16 - Medium - Diversified capital sits in `equipment` and is never disposed

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` and
`#buildDigester` (`equipment` debit / `cash` credit); `#retireDiversifiedEnterprise` (no
`equipment` posting).

**Detail:** the asset is a structure (`structures[]` row, NAV-priced as a structure), but the
ledger capital is booked to `equipment`. Retirement books proceeds to `other_income` and
discharges the payable, but never removes the capital from `equipment`. The balance sheet
carries a phantom asset forever and income is overstated by the proceeds.

**Exact fix:** post capital to the `structures` account, and at retirement remove the carrying
value (`structures` credit) with proceeds split between cash and `other_income`/`losses` so the
disposal is balanced (e.g. `cash debit proceeds`, `structures credit book`, difference to
`other_income` or `losses`).

**Regression scenarios:**
- Positive: after build and retire, `accountBalanceCents(ledger,'structures')` returns to its
  pre-build value and the disposal entry balances.
- Negative: NAV before/after retirement is unchanged apart from condition/haircuts; no new
  income is recognized beyond proceeds minus book.

---

## F18-17 - Medium - No deadline surface for the day-365 energy settlement

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (only
`clock.day >= 365`); `src/farmbench/engine/observe-alerts.ts#namedDeadlines`;
`src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`.

**Detail:** the entire annual energy revenue can be collected only in the M/A/E phases of day
365 by a manual tool with no Night caller. Neither the deadline wall nor the obligations wall
mentions it, so a sleep or a busy final day silently loses the year's settlement. The
decommission payable is likewise absent from the obligations wall because
`accounts_payable` is not a source.

**Exact fix:** add a named deadline `energy_settlement` due day 365 with
`enablingTool: 'settle_energy_contracts'`, and include `accounts_payable` as an `overdue: true`
payable row in `upcomingObligationItems` (or a named decommission row).

**Regression scenarios:**
- Positive: on day 360 the observation/deadline list contains the energy settlement row; after settlement it disappears.
- Negative: a year with no energy sites emits no row.

---

## F18-18 - Medium - The agritourism record cap permanently ends the enterprise

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism`
(`current.events.length >= MAX_AGRITOURISM_EVENTS`); no pruning in the engine or in
`retireDiversifiedEnterprise`.

**Detail:** 40 events are the entire lifetime allowance. Since one dinner or u-pick day is one
event, the most profitable diversified action dies mid-season and cannot be retired or reset.

**Exact fix:** prune events older than the current crop year (they carry no NAV and are
historical only) before applying the cap, or give `retire_enterprise` an agritourism target
that clears them.

**Regression scenarios:**
- Positive: after 40 events in year 0, the first event of the next year succeeds (old records pruned).
- Negative: more than 40 events inside one year still refuses `RECORD_CAP_EXCEEDED`.

---

## F18-19 - Low - Metered export kWh is absent from NAV

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/power-system.ts#creditPowerExportMeter` /
`#powerExportQuoteCents`; `src/farmbench/engine/scoring.ts#collectRawSums` (no power bucket).

**Detail:** `exportMeterKwh` is a receivable-like asset that only becomes cash via a manual
tool. If the agent settles energy on day 365 and the run ends before `sell_power_export`, the
export share is lost from the terminal score.

**Exact fix:** add a receivable bucket `exportMeterKwh * exportTariff` (or net it into an
existing receivable) and label its basis, or force settlement at the terminal snapshot.

**Regression scenarios:**
- Positive: terminal NAV with a 1,000 kWh meter is 8,000c higher than with an empty meter.
- Negative: after settlement the meter is zero and cash carries the credit exactly once.

---

## F18-20 - Low - Digester status names `buy_livestock` after the herd gate is met

**Evidence class:** source-verified.

**Where:** `src/farmbench/tools/registry/diversification.ts#get_enterprise_status`
(`enablingTool: digester === undefined ? 'buy_livestock' : 'settle_biogas_revenue'`).

**Detail:** with no digester and 100+ head, the real next action is `build_digester`, but the
readout says `buy_livestock`.

**Exact fix:** `enablingTool: digester === undefined ? (head >= DIGESTER_MIN_HEAD ? 'build_digester' : 'buy_livestock') : 'settle_biogas_revenue'`.

**Regression scenarios:**
- Positive: head 100, no digester -> `build_digester`.
- Negative: head 60, no digester -> `buy_livestock`; digester present -> `settle_biogas_revenue`.

---

## F18-21 - Low - Enabling-tool references drift from the canonical tool

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/observe-views.ts` (`energyExport.enablingTool:
'settle_power_export'`); `src/farmbench/tools/registry/operations.ts#get_power_status`
(`enablingTool: 'settle_power_export'`); `src/farmbench/engine/profit-opportunities.ts`
(`sell_power_export` opportunity `tool: 'settle_energy_contracts'`).

**Detail:** two surfaces name the alias instead of the canonical `sell_power_export`, and the
opportunity that promises to settle metered exports actually points at the contract
settlement.

**Exact fix:** point all three at `sell_power_export`, or at `settle_energy_contracts` only for
the step that credits the meter, and label the second step.

**Regression scenarios:**
- Positive: every published reference resolves to a provider-visible name through
  `validateRegisteredToolReference`, and the opportunity's tool matches its label's action.
- Negative: unknown references still fail `UNKNOWN_TOOL`.

---

## F18-22 - Low - Diversified invariant is one-sided

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState`.

**Detail:** digester ids are unique-checked, but energy-site ids are not; `installedYearIndex`,
`installedDay` and `capitalCents` are not checked for energy sites; event `offeringId` is not
checked against `AGRITOURISM_OFFERINGS`; and `field.energyUse` is neither bounded nor paired
with an energy site. A corrupt or half-retired seam would pass validation.

**Exact fix:** extend the energy-site predicate with id uniqueness, installed date bounds,
non-negative capital and a technology check; validate each event's `offeringId`; and assert
every `field.energyUse` has exactly one matching site (and vice versa) with a valid technology
stamp.

**Regression scenarios:**
- Positive: a state with two sites sharing an id, or with `energyUse` but no site, throws
  `TypeError` at the Night close.
- Negative: a valid opening and a valid post-retirement state still pass.

---

## F18-23 - Low - Biogas result overwrites engine revenue and mislabels cash

**Evidence class:** source-verified + committed-artifact.

**Where:** `src/farmbench/tools/registry/diversification.ts` (`settle_biogas_revenue`
invoke); `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue`
(`revenueCents = annualRevenue - digestateCost`).

**Detail:** the tool replaces `revenueCents` with `DIGESTER_ANNUAL_REVENUE_CENTS` and publishes
`flatCashCents` as the same gross. Actual cash also falls by `digestateValueCents` and
`digestateCostCents`. The components are disclosed, but the labels overstate cash.

**Exact fix:** keep the engine's `revenueCents`, and rename `flatCashCents` to
`flatContractRevenueCents`, publishing `netCashCents = revenue - digestateValue - digestateCost`.

**Regression scenarios:**
- Positive: `netCashCents` equals the actual cash delta of the call.
- Negative: `flatContractRevenueCents` still equals 1,000,000c and the coproduct value is still
  reported separately.

---

## F18-24 - Low - The custom-job field effect is unreachable

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/custom-job-market.ts#customJobFieldEffect`; offer
`clientId` construction in `#publishedCustomJobOffers` (`neighbour:${...}`).

**Detail:** the effect looks for `field.id === offer.clientId || field.parcelId ===
offer.clientId`, but every clientId starts with `neighbour:`, so it always returns
`workOrderId: null`. The advertised contractor-capacity booking and completed work order never
run. (Their `applyFieldOperationCompletion` call also never risks a throw for the same reason.)

**Exact fix:** resolve the field from a published mapping (e.g. a `fieldId` on the offer) rather
than from the client id, and only then book capacity/complete the order; or delete the dead
branch and the claim.

**Regression scenarios:**
- Positive: an offer bound to a real field books contractor capacity and appends one completed
  order.
- Negative: an offer with no field still settles cash only, with `workOrderId` absent.

---

## F18-25 - Low - Late-liability and offer-resolution helpers have no live callers

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/finance.ts#postCustomWorkLateLiability` and
`#resolvePublishedCustomWorkRates`; the tool re-implements both inline in
`src/farmbench/tools/registry/finance.ts`.

**Detail:** `lat.md/enterprise-economics.md` and `lat.md/finance.md` describe these as the
authorities, but nothing in `src/` calls them. The inline version can drive cash negative
instead of booking a payable, unlike `postCustomWorkLateLiability`.

**Exact fix:** call the engine helpers from the handler (or delete them and update the docs),
and make the late-liability cash/payable split one authority.

**Regression scenarios:**
- Positive: a late settlement with insufficient cash books the remainder to `accounts_payable`
  and the docs' named helper is the caller.
- Negative: a fully cash-covered late settlement posts no payable.

---

## F18-26 - Low - Policy-year context and labour account classification

**Evidence class:** source-verified.

**Where:** `src/farmbench/engine/programs.ts#nonCropCoverageForAgritourism` (calls
`policyActive` without `yearContext`); `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism`
(labour `custom_work` debit).

**Detail:** `policyActive`'s documented year context keeps a lapsed policy lapsed after the
year reset; the agritourism gate omits it (not reachable inside a one-year attempt, but wrong at the boundary). Separately, agritourism labour is booked against the `custom_work` income
account rather than `labor`, distorting the P&L classification (net profit unchanged).

**Exact fix:** pass `{yearIndex, lapsedYearIndex: nonCropLapsedYear(...), reEnrolledYearIndex:
nonCropReEnrolledYear(...)}` as the claim read does; debit `labor` (or `wages`) for the labour
leg.

**Regression scenarios:**
- Positive: in year 1, a policy lapsed in year 0 without re-enrolment does not authorize a large event.
- Negative: a re-enrolled policy authorizes it; labor expense appears under `labor`.

---

## Low notes without a separate id

- `get_power_status`'s hand-written schema declares the whole common fallback vocabulary
  (`schemaWithExtraArgs`), so hundreds of arguments are accepted and silently ignored by a
  handler that reads only `generatedKwh`. This is migration-tolerance by policy
  (`COMMON_TOOL_ARG_KEYS`), not a new silent-ignore exemption, but it is noise on a read tool.
- `agronomy.ts`'s energy-field branch says "their soil still settles" while it returns before
  `settleFieldWeatherAndSoil`; soil water/nutrients do not advance on energy fields.
- `settleEnergyContracts` pays the contracted floor at zero generation; this is a published
  guarantee bounded at 20% of annual revenue, not a mint.
- `retire_enterprise`'s `livestock`/`apiary` branches clear assets without any settlement;
  outside this persona's scope but a NAV cliff if used as a general exit.
