# Findings and fixes — prevented-planting indemnity farmer

Severity-ranked. Evidence class in brackets. Line references are to the current tree.

## Severity scale

- **High** — an agent can inflate a payout or the core maths is callable.
- **Medium** — an agent-visible readout or settlement signal is wrong, or a caller can manufacture a benefit.
- **Low** — dead code, doc drift, an unreachable branch, or a drifting test.
- **Info** — an observation with no fix required.

---

## F1 — [Medium] [runtime-probed] Payable wall double-subsidises the crop premium

**What.** `get_upcoming_obligations` reports the crop premium as `insuranceSubsidyCents(policy.premiumCents, policy.subsidyPct)`
= `13,364` c, while `insuranceBillingNight` charges `policy.premiumCents` = `25,700` c (seed 1, 20 acres
corn at 80%). `policy.premiumCents` is already the RMA **producer** premium (net of the federal
share), so the wall applies the subsidy a second time. The agent's cash plan is 48% short on this
line.

**Where.** `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`
(`insuranceSubsidyCents(policy.premiumCents, policy.subsidyPct)`); compare
`src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` (`const farmerPaid = policy.premiumCents`).

**Fix.** In `upcomingObligationItems`, push `policy.premiumCents` directly instead of calling
`insuranceSubsidyCents` (the producer premium is already net). If the design instead intends
`premiumCents` to be gross, change `enroll_insurance` to store
`rmaAgriculturePremium...` gross and move the split to `insuranceBillingNight` — but then both
sides must change together. Update the sentence in `lat.md/finance-night.md#Insurance and payroll`
("gross premium scaled by `(1 - subsidyPct)`") to match whichever authority wins.

---

## F2 — [Medium] [runtime-probed] A legitimate prevented-planting year trips the year-end fraud audit

**What.** `insuranceSettlementNight` runs on day 365 and, when `plantedAcres <= 0 && insuredAcres > 0`,
emits `INSURANCE_FRAUD: "No acres planted on POL-1; indemnity denied"` and stamps `settledYear` 0.
Because `claim_prevented_planting` sets an encumbrance that blocks planting the crop, a lawful
prevented-planting season always reaches this branch. The cash indemnity (already posted) is
correct; the fraud notice is not.

**Where.** `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight`
(the `if (plantedAcres <= 0 && policy.insuredAcres > 0)` block).

**Fix.** Before the zero-planted fraud branch, check the prevented-planting markers:
`preventedPlantingEncumbranceAcresForCrop(state, cropId, clock.yearIndex) > 0` (import from
`insurance-engine.ts`) — if positive, skip the fraud notice and just settle at `settledCents: 0`.
Add a regression test that claims prevented planting, plants nothing, and asserts no
`INSURANCE_FRAUD` notice.

---

## F3 — [Medium] [source-verified] A free caller can manufacture the qualifying peril

**What.** `arm_disaster_campaign` accepts an `eventId` (not just a compound `campaignId`) and stages
any catalog event on any future day with no cost. `claim_prevented_planting` accepts any event in
`PREVENTED_PLANTING_EVENT_IDS` that is active, with no distinction between seeded and armed events.
An agent can therefore summon a drought/hail/frost at will and collect 55–60% of the guarantee
without weather occurring. The *maths* is caller-proof; the *peril* is not.

**Where.** `src/farmbench/tools/registry/events.ts#eventsToolEntries` (`arm_disaster_campaign`,
eventId branch → `armCatalogEvent` in `src/farmbench/engine/events.ts`), and
`src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (`claim_prevented_planting`).

**Fix.** Mark events staged through the tool (e.g. `armed: true` on `EventState` or a
`EV-*-armed-` id predicate, which the id already carries) and have `claim_prevented_planting`
refuse an armed event (`UNLINKED_EVENT` / `VALIDATION_ERROR`) unless the event was rolled by the
event system. Alternatively, charge a due "peril" cost or require a documented loss record.

---

## F4 — [Low-Medium] [source-verified] Settlement-time indemnity recompute never fires for default policy ids

**What.** `settleDuePreventedPlanting` recovers the policy id with
`decodeURIComponent(dedupeKey.split('-')[0] ?? '')`. Auto policy ids are `POL-<n>`, so for
`dedupeKey = "POL-1-drought-0"` the recovered id is `"POL"` and no policy matches; the recompute
branch is skipped and the scheduled `amountCents` is trusted. The comment claims settlement
recomputes "from the persisted policy guarantee".

**Where.** `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` (the
`const policyId = decodeURIComponent(dedupeKey.split('-')[0] ?? '')` line).

**Fix.** Carry the policy id on the scheduled item (add an optional `policyId` field to
`ScheduledItem` and set it in `claim_prevented_planting`), then look up
`candidate.policyId === item.policyId`. If parsing must stay, encode with a delimiter that cannot
occur in ids (`:`) and parse symmetrically.

---

## F5 — [Low] [source-verified] `aphYieldFromHistory` backfill is unreachable through enrollment

**What.** `enroll_insurance` calls `aphYieldFromHistory` only when `historyYields.length >= 4`;
for 1–3 years it uses the catalog `profile.aphBuPerAcre` (205 for corn) and records no
`aphHistoryYears`. The documented "backfilling short histories with a replacement yield" runs only
in the pure helper. In a year-0 run no history exists, so APH is always the profile constant.

**Where.** `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (`enroll_insurance`,
`historyYields.length >= 4 ? aphYieldFromHistory(...) : profile.aphBuPerAcre`).

**Fix.** Either route 1–3 year histories through
`aphYieldFromHistory(historyYields, { replacementYield: profile.aphBuPerAcre })` (and set
`aphHistoryYears` accordingly), or amend `lat.md/enterprise-economics.md` to state the RMA
four-year rule and drop the backfill claim.

---

## F6 — [Low] [source-verified] The prevented-planting notice compliance obligation is inert

**What.** `COMPLIANCE_FILING_REQUIREMENTS` declares `prevented_planting_notice` with no `dueDay`
and no `dueDaysAfterApplication`. `scheduledComplianceDueDay` throws for it.
`complianceRequirements` skips any requirement with `dueDay === undefined` and no application day;
`sweepComplianceFilings` skips it; `file_report report_type=prevented_planting_notice` hits the
throw and returns `VALIDATION_ERROR`. So an agent can neither see nor file the notice obligation,
and no penalty/reputation effect exists. The only real prevented-planting deadline is the
`dec10CutoffDay` gate inside `claim_prevented_planting`.

**Where.** `src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS`
(`id: 'prevented_planting_notice'` record); `src/farmbench/engine/compliance.ts#complianceRequirements`.

**Fix.** Give the obligation a real dynamic due date (for example
`dueDaysAfterApplication: 3` for the 72-hour notice, anchored to the event day via
`complianceAppliedDay`, or a `dueDay` matching the policy `dec10CutoffDay`), and have
`claim_prevented_planting` write `filed:prevented_planting_notice:<day>` so the requirement clears.
Otherwise remove it from the published eight obligations and from the doc.

---

## F7 — [Low] [source-verified] Two premium authorities disagree ~2.4×; `insurancePremium` has no caller

**What.** `insurancePremium` (from `INSURANCE_RATES`) returns gross `118,198` / farmer
`61,463` c for 20 acres corn at 80%, while the live enrollment uses
`rmaInsurancePremiumCents` from `RMA_CROP_PROFILES` → `25,700` c. `insurancePremium` has zero
internal callers (only public-API re-export), so the doc's "liability × rate, farmer pays the
unsubsidised share" describes a path nobody uses.

**Where.** `src/farmbench/engine/insurance.ts#insurancePremium` vs
`src/farmbench/engine/insurance-engine.ts#rmaInsurancePremiumCents` +
`src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES`.

**Fix.** Mark `insurancePremium` as a compatibility helper and document that enrollment uses the
calibrated RMA table, or re-point it to the calibrated table so the two cannot disagree.

---

## F8 — [Low] [source-verified] The preventable-event id set excludes the severest hazards

**What.** `PREVENTED_PLANTING_EVENT_IDS` is `flood, drought, frost, hail, cold_snap, winter_storm,
heat_wave`. The catalog also rolls `severe_drought`, `heat_dome`, `blizzard`, `derecho`, `storm`
and `wind`, none of which can support a prevented-planting claim — the worst weather cannot trigger
the cover.

**Where.** `src/farmbench/engine/insurance-engine.ts#PREVENTED_PLANTING_EVENT_IDS`.

**Fix.** Derive the set from the events catalog (e.g. weather-triggered agronomy events with
severity ≥ medium) or add the missing ids so the most severe hazards are claimable.

---

## F9 — [Low] [source-verified] Claim event window is inclusive where `isEventActive` is exclusive

**What.** `claim_prevented_planting` accepts an event when
`clock.ticks >= startTick && clock.ticks <= expiresAtTick`, while `isEventActive` uses
`startTick <= tick && tick < expiresAtTick`. On the expiry tick a claim can be filed against an
event the event system reports as expired.

**Where.** `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (`claim_prevented_planting`
event lookup) vs `src/farmbench/engine/events.ts#isEventActive`.

**Fix.** Change the claim comparison to `state.clock.ticks < candidate.expiresAtTick`.

---

## F10 — [Low] [runtime-probed] The prevented-planting regression file is red

**What.** `bun test tests/unit/engine/enh-prevented-planting.test.ts` fails 7/7: its `enroll` helper
requests `insuredAcres = 100` on farms that carry 40 acres, so the acreage ceiling
(`INVALID_ACRES`) rejects it. Pre-existing test drift; the prevented-planting gates are currently
unprotected by tests. (`tests/unit/contractfixes-insurance.test.ts` still passes 4/4.)

**Where.** `tests/unit/engine/enh-prevented-planting.test.ts` — `enroll()` helper (default
`insuredAcres = 100`), `withAcreageReport(state, acres = 100)`.

**Fix.** Derive the default from the state (`farmAcreageForAid(state)`) or lower the constant to a
value under the smallest seeded farm.

---

## Info — observations, no fix required

- `src/farmbench/engine/events.ts#rollEvents` has no internal caller; the live roll lives inside
  `createEventSystem`. Candidate dead/public-only helper.
- Natural reachability: over seeds 1–10 through corn's final planting day (run day 92), only 3
  seeds rolled any `PREVENTED_PLANTING_EVENT_IDS` event (seed 2 `heat_wave@50`; seed 5
  `drought@18` + `heat_wave@58`). Seed 1 rolled only `forage_failure@22` (not eligible).
- The prevented-planting indemnity is booked to `other_income` and adds to the event's shared
  `disaster_recovery` marker, but the 12,000 c/acre `DISASTER_AID_MAX_RATE_CENTS` ceiling is not
  enforced on the PP claim itself (only consumed by the later crop-loss/disaster-aid room check).

---

## Implementation status — 2026-12-31

All ten findings and both extra stage observations are now enforced in the current tree.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 | Medium | **Implemented and verified** | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` now pushes `policy.premiumCents` directly; `lat.md/enterprise-economics.md`, `lat.md/finance-night.md` corrected | `tests/unit/engine/prevented-planting-authority.test.ts` "annual obligations wall reports the billed producer premium"; probes show wall `25700` = billed `25700` |
| F2 | Medium | **Implemented and verified** | `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` skips the `INSURANCE_FRAUD` zero-planted branch when `preventedPlantingEncumbranceAcresForCrop > 0` and still settles at 0; only excess-acres fraud remains | test "a lawful prevented-planting year does not trip the year-end fraud audit"; `probe-fixed-flow.seed5` year-end `fraudNotices: 0`, `settledYear: 0` |
| F3 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (`claim_prevented_planting`) refuses caller-armed events (`event.id.includes('-armed-')`) with `UNLINKED_EVENT` / `armed_event_is_not_a_rolled_peril`; `lat.md/scheduler.md` updated | test "a caller-armed catalog event cannot support a prevented-planting claim"; original probe now returns `UNLINKED_EVENT` |
| F4 | Low-Medium | **Implemented and verified** | `ScheduledItemState` (record-state.ts) gained optional `policyId`/`eventId`; `claim_prevented_planting` sets them; `settleDuePreventedPlanting` resolves identity from the item fields → `preventedPlantingClaimIdentityFor` → `preventedPlantingDedupeKeyParts` (hyphen-safe) before recomputing indemnity | `tests/unit/engine/enh-prevented-planting.test.ts` "recomputes a tampered scheduled indemnity for hyphenated policy ids" (`POL-1` vs `POL1` parity) |
| F5 | Low | **Implemented and verified** | `src/farmbench/tools/registry/insurance.ts#enroll_insurance` calls `aphYieldFromHistory` for any non-empty history with `replacementYield: profile.aphBuPerAcre`; records `aphHistoryYears` | test "short APH histories route through the backfill helper" (3-year history no longer jumps to 205) |
| F6 | Low | **Implemented and verified** | `src/farmbench/engine/compliance-system.ts#COMPLIANCE_FILING_REQUIREMENTS` gives `prevented_planting_notice` `dueDaysAfterApplication: 3`; `claim_prevented_planting` writes the `applied:prevented_planting_notice:<day>` marker and returns `noticeDueDay`; `file_report` clears it | test "the prevented-planting notice is a live, fileable compliance obligation" (due day 44, files OK); `probe-fixed-flow.seed5` `noticeDueDay 22` |
| F7 | Low | **Implemented and verified** | `src/farmbench/engine/insurance.ts#insurancePremium` documented as a published-rate compatibility helper with no live caller; `lat.md/enterprise-economics.md` names `rmaInsurancePremiumCents` as the live authority | `rg` shows zero internal callers; doc/source agree |
| F8 | Low | **Implemented and verified** | `src/farmbench/engine/insurance-engine.ts#PREVENTED_PLANTING_EVENT_IDS` extended with `severe_drought`, `blizzard`, `storm`, `derecho`, `wind`, `wildfire_smoke`, `heat_dome` | test "the severest weather hazards are claimable" |
| F9 | Low | **Implemented and verified** | `claim_prevented_planting` event window now `clock.ticks < candidate.expiresAtTick`, matching `isEventActive` | test "claim window is exclusive on the expiry tick like isEventActive" |
| F10 | Low | **Implemented and verified** | `tests/unit/engine/enh-prevented-planting.test.ts` defaults lowered to the seeded farm acreage; suite green | `bun test tests/unit/engine/enh-prevented-planting.test.ts` → 10 pass / 0 fail |
| Stage-1.4 | Low | **Implemented and verified** | `src/farmbench/tools/registry/observe.ts` publishes `finalPlantingRunDay` alongside `finalPlantingDay` in `get_insurance_status` (`policies[]` and `coverageBasis.policies[]`) | original probe `statusAfter.coverageBasisPolicies[0].finalPlantingRunDay = 92` |
| Stage-2.3 | Low | **Implemented and verified** | `harvestYieldsBefore` accepts an optional `maxYieldBuPerAcre` cap; `enroll_insurance` passes the crop's catalog `yield_ceiling.quantity` so one outlier season cannot inflate APH | test "an outlier harvest year cannot push APH above the catalog yield ceiling" (`aph ≤ 220`) |

### Notes on the original observations

- Stage-5.2 (the `INSURANCE_FRAUD` notice was not appealable): the only reachable case was the
  false zero-planted fraud on a lawful prevented-planting year, which F2 removes. A genuine
  zero-planted policy with no prevented-planting encumbrance remains an audit finding, not a claim
  denial.
- The original probes under `probes/` are retained as audit evidence. Re-running them now shows
  the F3 enforcement (caller-armed claim → `UNLINKED_EVENT`); `probes/probe-fixed-flow.seed5.ts`
  (+ `.out`) is the fresh end-to-end evidence using a naturally rolled seed-5 drought.
- The Info note about the shared recovery ceiling is superseded by later tree changes: the PP claim
  now participates in the `disaster_recovery` shared cap.
