# Diversified / ancillary-income farmer - FarmBench agentic-readiness audit

**Audit header (applies to every document in this folder)**

| Field | Value |
| --- | --- |
| Seed | `1` (designated; no run was executed) |
| Ruleset | `realism_v1` - the only ruleset `resolveRunConfig` produces |
| Opening scenario | `standard` canonical opening (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks |
| Persona | Diversified-income farmer: agritourism, field-to-energy, biogas/digestate, off-farm work, custom work |
| Audit kind | Source-only. **No** `bun test`, no full check chain, no live model provider, no dispatcher probe (not authorized). |
| Runtime evidence | None. Every runtime-behaviour row is marked **not re-probed**. |

## Method and evidence classes

Work was source-first. Every non-test Markdown page directly under `lat.md/`, the root
`README.md` and `CHANGELOG.md` were read first; `lat.md/tests/**` and `lat.md/.cache/**` were
excluded, and `plans/`/`deferred/` were not read. Reality was then re-derived from current code
starting at `TOOL_REGISTRY` and following `providerVisibleTools` / `exportToolSchemas` ->
`availableToolsForState` -> `validateToolArgs` / `normalizeToolArgKeys` -> `invokeTool` ->
handler -> engine mutation -> scheduler/Night -> observation -> ledger/scoring -> invariants.

Every material claim carries one of:

- **source-verified** - read directly in the current source at the named symbol.
- **committed-artifact** - stated by a committed artifact (`docs/reference/tools/*.json`,
  `lat.md/`, tests); dated evidence, not proof that today's source still behaves identically.
- **historical** - carried from the prompt's implementation notes or a prior report; never used
  to establish current status.
- **runtime-probed** - none in this audit.

Arithmetic over source can prove an impossibility or a mis-settlement, but it cannot prove that a
dispatcher path succeeds. A helper, constant or notice without a live caller is not treated as an
implemented loop.

## Overall verdict

**Partially functional.**

**Technical support:** partially functional. The seven-stage loop is exposed through registered
domain groups (`diversification`, `finance`, `market channels`, `insurance`, `operations`) and is
reachable from the opening state, and the main engine seams exist (agritourism
revenue/labour/standing, field conversion with a crop exclusion, metered energy settlement,
digester build/settle/apply, retirement with a decommission discharge, and one NAV fold). The
provider-facing surface and several settlement paths still carry defects, including one
Critical provider-schema omission that makes the non-crop insurance action impossible for a
native tool caller.

**Economic result:** **not established.** No fixed-seed 365-day run was executed (not
authorized). Source arithmetic only shows the shape: agritourism is strongly cash-positive and
bounded by a 40-event lifetime cap; field-to-energy is NAV-negative inside one year
(`energyNavDeltaCentsPerAcre` is `-330_000` cents/acre for solar and `-540_000` for wind);
a digester is roughly NAV-neutral in one year (`digesterNavDeltaCents()` is `0` before the
3,000-cent digestate costs); custom work is positive but capped. Neither profitability nor
failure of the persona is claimed.

## Findings

| Id | Severity | Summary |
| --- | --- | --- |
| F18-02 | **Critical** | `enroll_non_crop_policy` provider schema omits the required `sumInsuredCents` (and `deductibleCents`/`carriedCents`); the handler defaults it to 0 and returns `VALIDATION_ERROR`, so a native tool caller can never enroll a non-crop policy - the agritourism >20-head insurance prerequisite is unreachable. |
| F18-03 | **High** | `get_non_crop_insurance` provider schema omits `policyId`, so the read always resolves `UNKNOWN_POLICY` for a native caller. |
| F18-04 | **High** | `offer_agritourism` provider schema omits `heads`; every native agritourism event hosts the default one head, so the published per-offering and daily head limits and the insurance gate can never be exercised. |
| F18-05 | **High** | `acceptCustomJob` posts the late/failed liability twice in cash: it credits cash by `netCents` and then credits cash again for `liabilityCents`, so realized cash is `netCents - liabilityCents` while the result reports `netCents`. |
| F18-06 | **High** | `ALREADY_ACCEPTED` is not a registered tool code; a second `accept_custom_job` on the same offer is classified as a `HARNESS_ERROR` and pushed into the session's harness-error list. |
| F18-07 | **High** | `acceptCustomJob` applies the phase cap per call instead of cumulatively per phase, and posted offers let the caller author the rate and units, so a batch of fresh offers can drain the 4,000,000-cent season cap in one phase. |
| F18-08 | Medium | Late liability on custom work is caller-declared, not state-derived: `acceptCustomJob` ignores the offer's published `deadlineDay`/`deadlineYearIndex` and trusts caller `daysLate`/`completed`; `record_ancillary_income` likewise trusts caller `daysLate`. A rational agent never books it. |
| F18-09 | Medium | Two independent ancillary season caps exist (`extendedSystems.ancillary.incomeCents` for `record_ancillary_income` versus `customJobMarket.settled` for `accept_custom_job`), so the published dominance guard and 4,000,000-cent ceiling can be doubled to 8,000,000. |
| F18-10 | Medium | `record_ancillary_income` lets the same completed harvest evidence settle repeatedly in one day: the once-key is dropped for a same-day repeat, so the phase cap, not the evidence, is the only bound. |
| F18-11 | Medium | `record_ancillary_income` runs the owner-hour conflict only when `ownerHours` is supplied or `offFarmHours > 0`; a posted offer larger than the 12-hour budget settles when the argument is omitted. |
| F18-12 | Medium | `convertFieldToEnergy` checks only whole-field `cropStand` and `energyUse`; it does not refuse perennial blocks, zoned stands, ponds, pasture, intercrops, protected structures or land-enterprise use, although every reverse path refuses energy fields. |
| F18-13 | Medium | Annual energy settlement is not prorated by `installedDay`: a site converted on day 300 settles a full 365-day weather season on day 365 at the same contract terms as a day-1 site. |
| F18-14 | Medium | `settleBiogasRevenue` has no settlement-day gate (it pays on day 1), while `get_enterprise_status` publishes `settlementDueDay: 365` for the digester. |
| F18-15 | Medium | Retiring a digester strands its digestate inventory: `applyDigestate` refuses without an installed digester, and `byproductSaleGate` refuses to sell digestate, so the lot can never be consumed or realized. |
| F18-16 | Medium | Diversified capital is posted to the `equipment` account instead of `structures`, and retirement books proceeds as income without disposing the asset account, so the balance sheet keeps a phantom asset after divestiture. |
| F18-17 | Medium | The energy settlement window (only day 365, manual tool, no Night caller) is not on the observation deadline wall or the obligations wall; a missed call loses the year's entire energy revenue with no alert. |
| F18-18 | Medium | The agritourism event cap (40 lifetime records) has no pruning or retirement path; after 40 events the most profitable diversified action is permanently dead for the rest of the run. |
| F18-19 | Low | Metered export kWh (`extendedSystems.power.exportMeterKwh`) is a receivable-like asset that is absent from NAV, so unsettled export value is lost at the terminal snapshot. |
| F18-20 | Low | `get_enterprise_status` digester status reports `enablingTool: 'buy_livestock'` even after the 100-head gate is met and the real next action is `build_digester`. |
| F18-21 | Low | Tool references drift: `get_power_status` and the `energyExport` observation slice name the alias `settle_power_export`, and the `sell_power_export` opportunity names `settle_energy_contracts`. |
| F18-22 | Low | `assertDiversifiedState` validates digester ids but not energy-site id uniqueness, installed dates or capital, does not validate agritourism `offeringId`, and does not pair `field.energyUse` with an energy site. |
| F18-23 | Low | `settle_biogas_revenue` overwrites the engine's `revenueCents` with gross annual revenue and labels that gross `flatCashCents`, while actual cash also falls by the digestate production value and handling cost. |
| F18-24 | Low | `customJobFieldEffect` can never resolve a field: every published offer's `clientId` is `neighbour:`-prefixed, so the advertised contractor-capacity and work-order settlement never runs. |
| F18-25 | Low | `postCustomWorkLateLiability` and `resolvePublishedCustomWorkRates` have no live callers while `record_ancillary_income` re-implements the offer parse and late-liability posting inline. |
| F18-26 | Low | `nonCropCoverageForAgritourism` calls `policyActive` without the year context the lapsed-policy contract expects; `hostAgritourism` also debits labour to the `custom_work` income account instead of `labor`. |

F18-01 from the prior audit is treated as **historical** and not re-reported: the prompt's
implementation notes say it is resolved (retirement now discharges the decommission payable
against `accounts_payable` with proceeds and a cash gate), which matches current
`retireDiversifiedEnterprise`.

## Stage verdicts

| Stage | Verdict |
| --- | --- |
| 1. Orientation | Partially functional - all six reads registered; native schema gaps and one missing payable read |
| 2. Agritourism | Partially functional - engine works, insurance prerequisite unreachable natively, event cap |
| 3. Field-to-energy | Partially functional - exposed/reachable/settled once, with eligibility and timing gaps |
| 4. Biogas | Partially functional - build/settle/apply work; due-day mismatch and stranded coproduct |
| 5. Ancillary / custom work | Partially functional - two parallel paths with settlement and cap defects |
| 6. Monetization, exit, NAV | Partially functional - NAV counts each asset once; the ledger asset is not retired |
| 7. Profit and repeatability | Partially functional technically; economic viability not established |

## Index

| Document | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Orientation - published offerings, sites, policies, capital, liabilities |
| [02-agritourism.md](02-agritourism.md) | Agritourism - seasonal offerings, headcount, cover, labour, standing |
| [03-field-to-energy.md](03-field-to-energy.md) | Field-to-energy - conversion, metered settlement, power export |
| [04-biogas.md](04-biogas.md) | Biogas - digester build, revenue, digestate return |
| [05-ancillary-custom-work.md](05-ancillary-custom-work.md) | Ancillary / custom work - offers, caps, owner hours, costs, lateness |
| [06-monetization-exit-nav.md](06-monetization-exit-nav.md) | Monetization, exit and NAV - retirement, proceeds, obligations, both bases |
| [07-profit-repeatability.md](07-profit-repeatability.md) | Profit and repeatability - second cycle, guard paths, durability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | What was verified, how, and what remains unverified |
