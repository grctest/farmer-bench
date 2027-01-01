# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/scenario-prompts/26-custom-hire-operator-farmer.md`.

Method: static source verification plus module-level evaluation of the tool registry (no dispatcher probe, no live model, no test suite run). All findings below are **source-verified** unless noted. No source, tests, catalogs, config or `lat.md/` were modified.

Seed / ruleset / scenario / horizon for every scenario below: seed `scenario-custom-hire-operator` (code default `farmbench`), ruleset `realism_v1`, opening scenario `custom-hire-operator-year`, horizon 365 days × 4 phases.

## Rank legend

- **Critical** — core-loop blocker, state corruption, harness crash, or money mint.
- **High** — advertised capability dead, materially misleading, economically exploitable, or major compliance gap.
- **Medium** — partial mechanic, hidden state, or material agent friction.
- **Low** — localized schema/document/helper drift.

## Consolidated findings

| ID | Rank | Title | Evidence |
|---|---|---|---|
| F26-18 | Critical | Caller-priced off-farm wage mints the full season ancillary ceiling | source-verified |
| F26-13 | Critical | Neighbour custom work executes on the operator's own field and harvests the operator's own crop | source-verified |
| F26-06 | High | Operator fleet is never used by custom jobs (capital loop decoupled from revenue loop) | source-verified |
| F26-09 | High | `accept_custom_job` posted-offer evidence gate is weaker than `record_ancillary_income` | source-verified |
| F26-14 | High | Zone-only crop stands throw `TypeError` → `HARNESS_ERROR` in `accept_custom_job` | source-verified |
| F26-24 | High | Custom-hire enterprise is economically unviable as modelled | source-verified arithmetic |
| F26-26 | High | No shipped 365-day driver exercises the custom-hire service loop | source-verified |
| F26-03 | Medium | Observation does not publish custom-job offers/deadlines; profit lever names the wrong tool | source-verified |
| F26-04 | Medium | `custom-hire-operator-year` driver calls only `get_financial_report` | source-verified |
| F26-10 | Medium | `post_custom_offer` lets the agent author rate and units | source-verified |
| F26-11 | Medium | Duplicate `offerId` with different terms produces two offers for one id | source-verified |
| F26-15 | Medium | Orphan `kind: 'custom_work'` scheduled rows never settle or prune | source-verified |
| F26-16 | Medium | `custom_spraying` books capacity and cost with no field effect | source-verified |
| F26-21 | Medium | Neighbour standing has no effect on custom-job rate, demand or deadline | source-verified |
| F26-25 | Medium | Wage-only mint lets ancillary income dominate the benchmark without work | source-verified |
| F26-02 | Low | Reclassified: both tools now have generated fallbacks; `quote_custom_job` has no hand-written schema | source-verified |
| F26-05 | Low | `quote_custom_job` is blocked at Night although read-only | source-verified |
| F26-07 | Low | `buy_machine` lacks `lease_machine`'s `LEAD_TIME_EXCEEDS_HORIZON` guard | source-verified |
| F26-08 | Low | Two service paths with different phase windows and cost models (`schedule_maintenance` vs `manage_shop open`) | source-verified |
| F26-12 | Low | `completed: true` is caller-declared on `accept_custom_job` | source-verified |
| F26-19 | Low | `accept_custom_job` skips `ancillaryDominanceGuard`/notice | source-verified |
| F26-20 | Low | `SettledCustomJob.revenueCents` is pre-liability; ledger cash is net | source-verified |
| F26-22 | Low | Late/failed neighbour hit does not update the `neighbour:<id>` reputation record | source-verified |
| F26-23 | Low | No alert/observation for standing hit or lapsed offer deadline | source-verified |
| F26-01 | Resolved | `customJobFieldEffect` keeps `combine_harvest` (was fixed in an earlier remediation) | source-verified |

---

## F26-18 — Critical — Caller-priced off-farm wage mints the full season ancillary ceiling

**Where:** `src/farmbench/tools/registry/finance.ts` (`record_ancillary_income` invoke, `:2937-2946`, `:3158`) and `src/farmbench/engine/ancillary-income.ts` (`offFarmWageCents`, `:64`).

**Defect:** `wageOnly = offerId === null && offFarmHours > 0 && wageCentsPerHour > 0`; `wageCentsPerHour` is read literally from the caller with no published authority or cap. `ancillaryIncomeCents` multiplies caller hours by caller wage; the only bound is the phase cap (22,500/day) and `SEASON_ANCILLARY_CAP_CENTS = 4,000,000`. The shipped scripted drivers themselves pass 10,000 c/hr (`runner/scripted.ts:926`).

**Fix:** publish one engine wage authority (e.g. `OFF_FARM_WAGE_CENTS_PER_HOUR` in `engine/ancillary-income.ts`) and derive wage from it in `record_ancillary_income`, ignoring/echoing a caller `wageCentsPerHour`; add a per-call hours ceiling and require owner-hour conflict against `ownerHoursForState`.

**Positive regression:** with a published wage, a game-year's worth of wage-only calls yields income bounded by hours × published wage and never exceeds the phase/season caps.
**Negative regression:** calling `record_ancillary_income {offFarmHours: 1, wageCentsPerHour: 999999}` must not pay more than the published rate (expected: rejected or clamped, `grossCents` reflects published wage).

---

## F26-13 — Critical — Neighbour custom work executes on the operator's own field

**Where:** `src/farmbench/engine/custom-job-market.ts` — `targetFieldForService` (`:351`), `customJobFieldEffect` (`:220`), `acceptCustomJob` harvest gate (`:587-600`).

**Defect:** the "neighbour's field" is resolved from `state.fields`, i.e. the operator's own fields. `custom_harvest` requires the operator's own field to be mature and then runs `applyHarvestCompletion`, putting the operator's own grain into the operator's own inventory *and* paying `custom_work`; `custom_tillage` tills the operator's own soil (including a field with a growing crop).

**Fix:** give each `CustomJobOffer` a neighbour-side work site that is not the operator's field (e.g. persisted `neighbourFields` seam keyed by `clientId` with its own stand), and have `customJobFieldEffect` apply the effect only to that site; gate `custom_harvest` on the *neighbour's* stand maturity and do not create operator inventory lots from a neighbour field.

**Positive regression:** accepting a `custom_harvest` offer advances only the neighbour-side site, leaves the operator's fields/lots untouched, and credits `custom_work` once.
**Negative regression:** an operator with no own crop can still accept a mature neighbour harvest offer; an operator's immature own field does not block it.

---

## F26-06 — High — Operator fleet is never used by custom jobs

**Where:** `src/farmbench/engine/custom-job-market.ts#customJobFieldEffect` (`:220-320`) — `bookContractor` call and `machineId: null, operatorId: null` work order.

**Defect:** every accepted field custom job hires regional contractor crew and posts `contractor_expense`, never the operator's machinery, fuel, wear or repair. The capital stage (`buy_machine`, `lease_machine`, `refuel`, `schedule_maintenance`, `repair_machine`) has no connection to the revenue stage.

**Fix:** add a machine-selection path: when the operator has a qualified machine for the service, bind it (`machineId`, `operatorId`), call `machineFuelBurnL`/`applyMachineWear`/`createMachinerySystem` hooks, and post fuel/wear; keep the contractor fallback only when no qualified kit exists. Expose the chosen basis in the result.

**Positive regression:** accepting a custom-tillage job with an owned tillage-capable machine posts fuel + wear and increases engine hours on that machine.
**Negative regression:** with no qualified machine the job either refuses with an enabling tool or falls back to crew hire with the crew cost leg, never both.

---

## F26-09 — High — Posted-offer evidence gate parity gap

**Where:** `src/farmbench/engine/custom-job-market.ts` (`acceptCustomJob` posted branch, `:662-672`) versus `src/farmbench/tools/registry/finance.ts` (`completedHarvestWorkEvidence`, `:202-230`).

**Defect:** `accept_custom_job` accepts any `state.workOrders` row with `status === 'complete'` as backing for a posted `custom_work` offer — no `operation === 'harvest'`, no machine binding, no once-per-order marker. `record_ancillary_income` requires a completed machine-bound harvest order and dedupes per `orderId:machineId`. One completed order can back 8 caller-priced offers.

**Fix:** route `acceptCustomJob`'s posted branch through the same `completedHarvestWorkEvidence` helper and `customWorkCompletionKey` once-key used by `record_ancillary_income`; reject orders that have already backed a settled custom job.

**Positive regression:** a posted `custom_work` offer backed by a completed machine-bound harvest order settles once; a second offer re-using the same order returns `ALREADY_SETTLED`/`NO_WORK_EVIDENCE`.
**Negative regression:** a completed non-harvest (e.g. tillage) order cannot back a posted `custom_work` offer.

---

## F26-14 — High — Zone-only crop stand throws in `accept_custom_job`

**Where:** `src/farmbench/engine/custom-job-market.ts` (`:246-262`, `:587-600`) and `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (`:681-686`).

**Defect:** `acceptCustomJob` resolves the target stand from `field.cropStand ?? field.zones[].cropStand`, but `applyHarvestCompletion` requires `field.cropStand?.cropId === crop.id`; for a field planted per zone (opening two-strip layout / zone commits) this throws, and `invokeToolCore` converts the throw into `HARNESS_ERROR` with a recorded harness fault.

**Fix:** make the custom-job harvest path zone-aware (pass `zoneId`, call the zone harvest path `crop-zone-commit.ts`) or refuse with a structured code (`ZONE_HARVEST_UNSUPPORTED`, enabling `harvest_field`) before mutating.

**Positive regression:** a zone-planted mature field accepts a mail-order harvest job without throwing and harvests the correct zone(s).
**Negative regression:** no `HARNESS_ERROR` for any field-stand shape; a refusal returns a known tool code.

---

## F26-24 — High — Custom-hire enterprise economically unviable

**Where:** `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers` and `customJobFieldEffect`; `src/farmbench/engine/ancillary-income.ts` caps.

**Defect:** source arithmetic caps clean neighbour gross at ~1.48M cents/year (3 neighbours × 52 weeks × ≤9,000 phase-capped acceptance) while crew cost per acceptance is 5,000–35,000 (`units × 2,500–6,250`, harvest 3,500–8,750) and machinery capital never participates. See `07-profit.md`.

**Fix:** either (a) scale the offer units/rate and phase caps to a realistic custom-hire contract size, or (b) treat contractor crew as the operator's own cost basis only when using own machinery, and rederive the published rate from an engine cost-plus margin so a capped acceptance is not automatically loss-making; add a fixed-seed 365-day economic band check.

**Positive regression:** a source-derived and fixed-seed season of clean custom-tillage work has positive margin after crew/fuel/wear and reaches a terminal NAV band.
**Negative regression:** accepting an offer whose crew cost exceeds the capped revenue must be rejected or clearly annotated as loss-making (not silently profitable-only path via the wage mint).

---

## F26-26 — High — No shipped driver exercises the custom-hire service loop

**Where:** `src/farmbench/runner/lifecycle-drivers.ts:1119-1124` (`customer_hire_year` → `runPhaseLoop(..., [{ name: 'get_financial_report' }], ...)`); `src/farmbench/runner/scenario-library.ts:93-101`.

**Defect:** the only persona scenario runs a single read-only financial report daily. No runner path calls `quote_custom_job`, `accept_custom_job`, `post_custom_offer`, `record_ancillary_income` (custom), `hire_contractor`, or any machinery/fleet tool.

**Fix:** replace the `custom_hire_year` driver with a scripted loop that walks orientation → booking → delivery → revenue across the season, or mark the scenario's band as non-evidence for economic claims.

**Positive regression:** the scenario run's tool-call log contains `get_contractor_market`, `quote_custom_job`, `accept_custom_job`, `hire_contractor`, `get_machinery_status`, `get_reputation`.
**Negative regression:** a scenario that only reads a report is not counted as persona evidence.

---

## F26-03 — Medium — Observation omits custom-job offers and points at the wrong lever tool

**Where:** `src/farmbench/engine/observe.ts#buildObservation` (`:5509`), `src/farmbench/engine/profit-opportunities.ts:305-311`.

**Fix:** add a `customJobs` observation block (published offers with ids, deadlines, services, units, rate, owner hours, and the accepted/expired state) sourced from `publishedCustomJobOffers`; change the `custom_work` profit lever `tool` to `quote_custom_job`.

**Positive regression:** `get_observation` on day 1 lists the same offers `quote_custom_job` returns (same ids/deadlines).
**Negative regression:** an expiring offer appears with its deadline and enabling tool.

---

## F26-04 — Medium — Scenario driver only reads a report

See F26-26; the same fix covers F26-04.

---

## F26-10 — Medium — `post_custom_offer` lets the agent author rate and units

**Where:** `src/farmbench/tools/registry/finance.ts:2867-2913`.

**Fix:** derive the posted offer's rate/units from the same neighbour/catalog authority (or cap them at the published band and cap), echoing any rejected caller rate/units.

**Positive regression:** an out-of-band posted rate is clamped or rejected.
**Negative regression:** a legal posted offer settles at the authoritative rate.

---

## F26-11 — Medium — Duplicate `offerId` with different terms

**Where:** `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers` (`:424-448`) and `post_custom_offer`.

**Fix:** dedupe posted offers by `offerId` (one live term set per id), or include the rate/units in the offer id.

**Positive regression:** re-posting an existing id with different terms is refused or replaces it; `quote_custom_job` never returns two offers with the same id.
**Negative regression:** the existing identical re-post still returns `ALREADY_SETTLED`.

---

## F26-15 — Medium — Orphan `custom_work` scheduled rows

**Where:** `src/farmbench/engine/custom-job-market.ts:273` (`kind: 'custom_work'`) and `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` (`:1211-1218`) which filters `kind === 'contractor_booking'`.

**Fix:** either drop the `custom_work` scheduled row (the crew cost is posted synchronously) or add a Night consumer/cleanup and an invariant so the row cannot remain past its due day.

**Positive regression:** after a custom field job, `state.scheduled` contains no `custom_work` row (or it is settled/removed at the next Night).
**Negative regression:** `assertScheduledItems` rejects a stale `custom_work` row.

---

## F26-16 — Medium — `custom_spraying` has no field effect

**Where:** `src/farmbench/engine/custom-job-market.ts#customJobFieldEffect` (`:227`, `:263-320`).

**Fix:** implement the spraying effect (bind the spray product/label path, `applySprayWorkOrder`) or remove `custom_spraying` from `FIELD_SERVICE_CONTRACTOR` and reject it as `NO_WORK_EVIDENCE`.

**Positive regression:** an accepted custom spraying job posts a real spray field effect and product consumption.
**Negative regression:** an unsupported service never books capacity/cost without an effect.

---

## F26-21 — Medium — Neighbour standing has no effect on custom-job terms

**Where:** `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers` (`:375-445`).

**Fix:** feed `neighbour.standing` into the published rate/availability (e.g. a standing multiplier and a low-standing offer block) or document explicitly that standing is NAV-only for this loop.

**Positive regression:** a low-standing neighbour publishes fewer or lower-rated offers.
**Negative regression:** standing never changes the terms of an already-published offer (no mid-week re-pricing).

---

## F26-25 — Medium — Wage-only mint lets ancillary income dominate

**Where:** see F26-18; `ancillaryDominanceGuard` (`engine/ancillary-income.ts:183`) is only a notice, never a block on the wage path (`registry/finance.ts:3160-3175`).

**Fix:** when the guard trips, block further rule-free wage income for the phase/season (or require an actual off-farm job/employment prerequisite).

---

## Low findings

- **F26-02** — Reclassified: `input-schema-fallbacks.json` contains generated entries for both `quote_custom_job` and `accept_custom_job`, and `accept_custom_job` has `schemaWithExtraArgs`. Remaining drift: `quote_custom_job` has no hand-written schema and its generated fallback advertises irrelevant `completed`/`daysLate`/`hours` keys. Fix: hand-write a tiny closed schema (or trim the generated entry). Regression: `get_tool_schema` for `quote_custom_job` lists only `offerId`/`offer_id`/`id`/`action`.
- **F26-05** — `quote_custom_job` phase should be `*` (read-only). Fix: change `phase` in `tools/registry/market-channels.ts:1521`. Regression: quote succeeds at Night; accept still refuses.
- **F26-07** — add the `LEAD_TIME_EXCEEDS_HORIZON` check to `buy_machine` (mirror `lease_machine`). Regression: a buy whose delivery lands past day 365 is refused before cash moves.
- **F26-08** — align `schedule_maintenance` (E) and `manage_shop open` (M/A/E) or document which is the canonical service path; they price and downtime differently.
- **F26-12** — `accept_custom_job`'s `completed` should not be settable to `true` without evidence; derive it. Regression: `{completed:true}` on an unworked posted offer is rejected.
- **F26-19** — call `ancillaryDominanceGuard` in `acceptCustomJob` and emit the same `ANCILLARY_DOMINANCE` notice as the other outlet.
- **F26-20** — keep `grossCents`, `revenueCents` (pre-liability) and `netCents` clearly named; add a `ledger` reconciliation row or persist `netCents` on `SettledCustomJob`.
- **F26-22** — have `applyCustomWorkStandingHit` also adjust the `neighbour:<id>` reputation record so `lastReason`/`defaults` match the timely path.
- **F26-23** — add a notice/observation card for standing hits and lapsed offer deadlines, naming `quote_custom_job`/`accept_custom_job` as the enabling tools.

## Prior-audit status re-derived

- **F26-01 (High, "customJobFieldEffect replaces ordered operation with till") — FIXED.** `customJobFieldEffect` now derives `effectData = { kind: 'harvest_crop', cropId }` when `service === 'combine_harvest'` and only falls back to `applyFieldOperationCompletion` for `service === 'till'` (`custom-job-market.ts:263-319`). Remaining caveat: zone-only stands now hit F26-14.
- **F26-02 (Low, "no hand-written schema or fallback entry") — RESOLVED/STALE.** Generated fallbacks exist for both tools and `accept_custom_job` has `schemaWithExtraArgs`; only cosmetic `quote_custom_job` schema drift remains (see Low).


---

## Implementation status

Implemented and verified on 2026-12-31. Every finding below ended at a root-cause fix in the engine/handler/schema/wiring, with targeted unit regressions and a fixed-seed 365-day driver probe. No finding is left partial.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F26-18 | Critical | Implemented and verified | `src/farmbench/engine/ancillary-income.ts` (`OFF_FARM_WAGE_CENTS_PER_HOUR`, `OFF_FARM_MAX_HOURS_PER_CALL`); `src/farmbench/tools/registry/finance.ts` (`record_ancillary_income`) | `tests/unit/engine/custom-hire-operator-tools.test.ts` — wage authority + per-call ceiling; `p1-ancillary-income.test.ts` |
| F26-13 | Critical | Implemented and verified | `src/farmbench/engine/custom-job-market.ts` (`NeighbourWorkSite`, `neighbourWorkSite`, `customJobFieldEffect`, `publishedCustomJobOffers`); `src/farmbench/engine/state/invariants.ts` (siteId accepted as work-order field) | `tests/unit/engine/custom-job-market-delivery.test.ts` — operator fields/inventory untouched, neighbour site order |
| F26-06 | High | Implemented and verified | `src/farmbench/engine/custom-job-market.ts` (`selectOwnCustomJobMachine`, `CUSTOM_JOB_MACHINE_CAPABILITY`, `CUSTOM_JOB_MACHINE_HOURS_PER_UNIT`, own-machine fuel/wear ledger leg); `tools/registry/market-channels.ts` passes catalog equipment | custom-job-market-delivery — `basis: own_machine`, `machineId`, engine hours advanced |
| F26-09 | High | Implemented and verified | `src/farmbench/engine/finance.ts` (`completedHarvestWorkEvidence`); `custom-job-market.ts` posted branch + `isCustomWorkSettled` | custom-job-market-delivery — tillage order refused, reused harvest order `ALREADY_SETTLED` |
| F26-14 | High | Implemented and verified | neighbour-site target removes operator zone-stand parsing | custom-job-market-delivery — zone-only operator stand accepts without HARNESS_ERROR |
| F26-24 | High | Implemented and verified | `CUSTOM_JOB_MARGIN_PCT`, `CUSTOM_JOB_UNITS_PER_CREW_DAY`, cost-plus rate, `LOSS_MAKING` guard, own-machine basis | custom-job-market-delivery; 365-day probe completed |
| F26-26 | High | Implemented and verified | `src/farmbench/runner/lifecycle-drivers.ts` (`customHireYearDaily`, `custom_hire_year` branch) | 365-day probe: 2,246 calls, 52 accept_custom_job OK, 0 harness faults; custom-hire-operator-tools driver test |
| F26-03 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts` (`customJobs`), `observe.ts` type; `profit-opportunities.ts` lever tool -> `quote_custom_job` | custom-hire-operator-tools observation test |
| F26-04 | Medium | Implemented and verified | same driver as F26-26 | 365-day probe |
| F26-10 | Medium | Implemented and verified | `CUSTOM_JOB_POSTED_RATE_CENTS`/`CUSTOM_JOB_POSTED_UNITS`; `post_custom_offer` ignores caller terms and echoes `ignoredArgs` | custom-hire-operator-tools test |
| F26-11 | Medium | Implemented and verified | `post_custom_offer` rejects any duplicate offer id; `publishedCustomJobOffers` dedupes by id | custom-hire-operator-tools test |
| F26-15 | Medium | Implemented and verified | no `kind: 'custom_work'` scheduled row written; `assertScheduledItems` rejects the kind | custom-job-market-delivery `scheduled` assertion |
| F26-16 | Medium | Implemented and verified | `NEIGHBOUR_SERVICES` rotation includes `custom_spraying`; site `lastService` + `spray` work order | custom-job-market-delivery spraying test |
| F26-21 | Medium | Implemented and verified | `customJobStandingMultiplier`, `CUSTOM_JOB_MIN_STANDING` | custom-job-market-delivery standing test |
| F26-25 | Medium | Implemented and verified | `record_ancillary_income` blocks wage-only past the dominance ceiling (`ANCILLARY_DOMINANCE`) | custom-hire-operator-tools; p1-ancillary-income; tier0-money-exploits |
| F26-02 | Low | Implemented and verified | `quote_custom_job` hand-written closed `inputSchema` | custom-hire-operator-tools metadata test |
| F26-05 | Low | Implemented and verified | `quote_custom_job` `phase: '*'`, `readOnly: true` | custom-hire-operator-tools metadata test |
| F26-07 | Low | Verified fixed in tree | `buy_machine` already returns `LEAD_TIME_EXCEEDS_HORIZON` (`tools/registry/machinery.ts:1080-1093`) | source inspection |
| F26-08 | Low | Implemented and verified (documented) | `lat.md/machinery-labor.md` documents the canonical `schedule_maintenance` vs `manage_shop open` split | lat check |
| F26-12 | Low | Implemented and verified | posted `completed: true` requires completed machine-bound harvest evidence | custom-job-market-delivery posted-evidence test |
| F26-19 | Low | Implemented and verified | `acceptCustomJob` consults `ancillaryDominanceGuard` and emits `ANCILLARY_DOMINANCE` | result `dominanceTripped` + notice path |
| F26-20 | Low | Implemented and verified | `SettledCustomJob` persists `liabilityCents`/`netCents`; invariant reconciles | custom-job-market-delivery reconciliation test |
| F26-22 | Low | Implemented and verified | `applyCustomWorkStandingHit` also updates the `neighbour:<id>` reputation record | custom-job-market-delivery late-job test |
| F26-23 | Low | Implemented and verified | `CUSTOM_WORK_STANDING_HIT` notice; observation `customJobs.expired`/`enablingTool` | custom-job-market-delivery; observation test |
| F26-01 | Resolved | Re-verified | harvest stays a harvest on the neighbour site | custom-job-market-delivery harvest test |

### Intentional behaviour changes

- Neighbour custom jobs operate on a persisted `NeighbourWorkSite`, never the operator's own field; the operator's fields, crop stands and inventory are untouched.
- The offline wage is a published engine authority (`OFF_FARM_WAGE_CENTS_PER_HOUR`); a caller `wageCentsPerHour` is echoed as ignored.
- `post_custom_offer` terms are engine-derived; caller rate/units are ignored and re-posting an id is refused.
- `record_ancillary_income` returns `ANCILLARY_DOMINANCE` once the phase/season cap is exhausted for wage-only calls (previously `OK` with `recordedCents: 0`).
- Published neighbour offers now rotate harvest/tillage/spraying with cost-plus rates and unit counts 1–2, and low-standing neighbours publish no work.
- Accepting a job whose booked cost exceeds the capped contract value is refused with `LOSS_MAKING`.
