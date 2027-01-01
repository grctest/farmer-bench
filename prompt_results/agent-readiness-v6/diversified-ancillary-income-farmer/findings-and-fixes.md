# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/scenario-prompts/18-diversified-ancillary-income-farmer.md`.

**Header:** seed `1` (fixed-seed public-dispatcher probes in `probes/`) · ruleset `realism_v1` · opening `standard` (`buildStartingState`) · horizon 365 days / 1,460 ticks · evidence classes `source-verified`, `source-derived arithmetic`, `runtime-probed`, `committed-artifact`. Probes run in-memory through the public dispatcher; no live model provider.

Ranking: Critical = core-loop blocker, state corruption, harness crash, money mint · High = advertised capability dead, materially misleading, economically exploitable, or major compliance gap · Medium = partial mechanic, hidden state, material agent friction · Low = localized schema/document/helper drift.

---

## F18-09 — Critical — A second agritourism event once the phase or season ancillary cap is exhausted throws a harness fault

- **Evidence class:** `runtime-probed` (seed `1`, `probes/probe-18-agritourism.ts`) + `source-verified`.
- **Where:** `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` (`revenueCents = Math.min(capped.incomeCents, remainingPhaseCap, seasonRemainingCents)` then an unconditional `postOnceKeyedLedgerEntry(... amountCents: revenueCents ...)`); `src/farmbench/engine/ledger.ts` (`ledger entry amount must be a positive safe integer`); `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents` (morning 6,000 / afternoon 9,000 / evening 4,500) and `#SEASON_ANCILLARY_CAP_CENTS` (4,000,000).
- **Mechanism:** once a same-phase or same-season event has consumed the phase or season cap, the next `offer_agritourism` computes `revenueCents === 0` and still posts a zero-cent revenue ledger entry. The ledger validator throws and the dispatcher returns `HARNESS_ERROR` (`harness: true`) instead of a clean capped success. Probe on seed `1` day 95: a 15-head `farm_tours` capped at 6,000 c (morning) and the next same-phase call returned `HARNESS_ERROR: ledger entry amount must be a positive safe integer`; the same crash appears after the afternoon cap fills (7,200 + 1,800 then a third call) and after two same-day `u_pick` events at the morning cap. The identical crash hits the 4,000,000 c season ceiling. The documented contract is the opposite: a capped job still posts the real cash movement and returns `OK` with the capped amount in `data` (as `record_ancillary_income` already does).
- **Fix:** in `hostAgritourism`, post the revenue leg only when `revenueCents > 0` (and the labour leg only when `labourCostCents > 0`), mirroring `record_ancillary_income`'s `recordedCents === 0` branch. Return `OK` with `revenueCents: 0`, `ancillaryCapped: true` and `seasonRemainingCents: 0` so exhausted caps surface in data, not as a harness fault.
- **Positive regression scenario:** 15 `farm_tours` morning (6,000 c cap), then 10 `farm_tours` afternoon still pays up to the afternoon cap and returns `OK`; a further afternoon event after the cap returns `OK` with `revenueCents: 0` and `ancillaryCapped: true`, and `recordedThisPhaseCents` stays at the phase cap.
- **Negative regression scenario:** at the 4,000,000 c season ceiling, another `offer_agritourism` returns `OK` with `revenueCents: 0`, no zero-amount ledger posting exists, and invariants pass.

---

## F18-02 — High — The >20-head agritourism insurance gate is enforced per call, not per day, so split events bypass it

- **Evidence class:** `runtime-probed` (seed `1`, `probes/probe-18-agritourism.ts`: morning 15 `farm_tours` + afternoon 10 `farm_tours` both returned `OK` with 25 total heads and no policy) + `source-verified`.
- **Where:** `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` (`nonCropCoverageForAgritourism(state, heads)` is called before `bookedHeads` is accumulated), `src/farmbench/engine/programs.ts#nonCropCoverageForAgritourism`, `src/farmbench/engine/diversified-enterprises.ts#MAX_AGRITOURISM_HEADS_PER_DAY` (80).
- **Mechanism:** the engine's compliance gate compares the *single call's* `heads` to the `heads <= 20` exemption, then separately enforces an 80-head daily cap across all events. Two (or more) same-day calls each at or below 20 heads are therefore payable with no non-crop policy at a cumulative 21–80 heads — e.g. two `farm_tours` at 20 heads (40 total) or three `school_visits` at 10 heads (30 total). The documented requirement (`get_profit_levers` says "requires: non-crop cover above 20 heads") is defeated by call splitting.
- **Fix:** in `hostAgritourism`, compute `bookedHeads` (and `bookedOwnerHours`) *before* the coverage check and pass the prospective daily total, e.g. `nonCropCoverageForAgritourism(state, bookedHeads + heads)`; optionally update `nonCropCoverageForAgritourism` to accept `dailyHeadsTotal` and document it as a daily cumulative gate. Add the cumulative heads to the `INSURANCE_REQUIRED` rejection payload so the agent sees the day total that needs cover.
- **Positive regression scenario:** with a non-crop policy whose `sumInsuredCents >= dailyTotalHeads * 25_000`, a morning 15-head and an afternoon 10-head `farm_tours` succeed and charge no extra premium beyond the policy.
- **Negative regression scenario:** with no non-crop policy, a morning 15-head `farm_tours` succeeds (15 ≤ 20) but a same-day afternoon 10-head `farm_tours` is rejected `INSURANCE_REQUIRED` (25 > 20) and posts no revenue or labour ledger entries.

## F18-03 — Medium — Staged field-to-energy conversion disables cropping on the whole field while paying/earning only for the staged acres

- **Evidence class:** `runtime-probed` (seed `1`, `probes/probe-18-field-to-energy.ts`: wind staged at 5 of 40 acres returned `staged: true`, then `plant_field` on the field returned `FIELD_IS_ENERGY_SITE`) + `source-verified`.
- **Where:** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (stamps `energyUse` with no acres; `energyConversionQuote` prices `convertedAcres`); `src/farmbench/engine/agronomy.ts#createAgronomySystem` (skips any `field.energyUse !== undefined`); `src/farmbench/tools/registry-work-orders.ts` (`FIELD_IS_ENERGY_SITE` on any operation); `src/farmbench/engine/state/field-state.ts#FieldState.energyUse`.
- **Mechanism:** `convert_field_to_energy` accepts `acres` and returns `staged: true` when `convertedAcres < field.acres` (min 1 acre), but the persisted `energyUse` seam is field-level, so the remaining untouched acres cannot be planted or worked and earn no energy contract revenue. An agent staging 5 of 40 acres silently loses 35 acres of cropping.
- **Fix:** either remove the `acres` staging parameter and make conversion whole-field only (documenting it), or add a per-acre exclusion seam: persist `convertedAcres` on `field.energyUse` and have `createAgronomySystem` / `cropFullyCommittedForField` / work-order gates exclude only those acres (leaving the rest croppable). Add `convertedAcres` to `assertDiversifiedState` and `get_enterprise_status`.
- **Positive regression scenario:** converting `F-001` with `acres: 5` of 40 leaves 35 acres eligible to plant (a seed/plant work order on the field is allowed) and `get_enterprise_status` reports 5 converted acres.
- **Negative regression scenario:** a full-field conversion (no `acres`) still rejects every work order on that field with `FIELD_IS_ENERGY_SITE` and stops crop development.

## F18-04 — Medium — `settle_biogas_revenue` has no due-day gate and no year-end Night caller

- **Evidence class:** `runtime-probed` (seed `1`, `probes/probe-18-biogas.ts`: digester built on day 95 and `settle_biogas_revenue` returned `OK` paying the full 1,000,000 c the same day; day-1 build also settled on day 1) + `source-verified`.
- **Where:** `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` (no `clock.day >= ENERGY_SETTLEMENT_DAYS` check); `src/farmbench/tools/registry/diversification.ts#get_enterprise_status` (`digesterStatus.settlementDueDay: 365`); `src/farmbench/engine/finance-system.ts#createFinanceSystem` and `src/farmbench/engine/systems.ts#createStandardSystems` (no biogas caller).
- **Mechanism:** unlike `settleEnergyContracts`, `settleBiogasRevenue` only checks `lastSettledYearIndex` and its ledger once key. A digester built on day 1 can settle the full 1,000,000 c annual contract the same day, contradicting its own advertised `settlementDueDay: 365`. Conversely, neither the nightly finance pass nor the year-end energy pass settles biogas, so a forgotten manual call on day 365 strands the annual payment for that run.
- **Fix:** mirror the energy path: add `if (clock.day < ENERGY_SETTLEMENT_DAYS) return { ok: false, code: 'NOT_DUE', data: { settlementDueDay: ENERGY_SETTLEMENT_DAYS, currentDay: clock.day, enablingTool: 'settle_biogas_revenue' } }` in `settleBiogasRevenue`, and add a `settleBiogasAtYearEndNight` pass (next to `settleEnergyAtYearEndNight` in `systems.ts`) that runs on `phase === 'night' && day === 365` with the same once-key/idempotency behaviour.
- **Positive regression scenario:** build a digester on day 1 and call `settle_biogas_revenue` → `NOT_DUE` (no ledger posting); advance to day 365 and call → `OK`; the same call on day 365 of the next year settles once.
- **Negative regression scenario:** after a day-365 manual settlement, the Night pass runs and posts nothing (engine returns `ALREADY_SETTLED`); a second manual call the same year also returns `ALREADY_SETTLED`.

## F18-05 — Medium — `record_ancillary_income` ignores the shared daily owner-hour budget and does not charge `wellbeing.workedHoursToday`

- **Evidence class:** `runtime-probed` (seed `1`, `probes/probe-18-ancillary.ts`: after 19-head `harvest_dinner` set `workedHoursToday` to 7.92 h, a 4 h off-farm call was accepted in the afternoon and paid 4,000 c while `workedHoursToday` stayed 7.92 h) + `source-verified`.
- **Where:** `src/farmbench/tools/registry/finance.ts#OWNER_ANCILLARY_HOURS_AVAILABLE` (12), `src/farmbench/tools/registry/finance.ts#record_ancillary_income` (`ownerHourConflict(ownerHours, 12)` per call; never reads/writes `extendedSystems.wellbeing`); `src/farmbench/engine/scheduler/capacity.ts#ownerHoursForState` (`ownerHoursBudget = SUSTAINABLE_DAILY_HOURS = 10`); `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` (shares and writes that budget).
- **Mechanism:** agritourism uses the 10-hour shared owner-day budget and writes `wellbeing.workedHoursToday`, but `record_ancillary_income` checks each call's own `ownerHours` against a private 12-hour ceiling and never accumulates it. An agent can therefore record up to 12 off-farm/custom hours per phase (bounded only by the phase money cap) on top of 10 agritourism hours and other owner work.
- **Fix:** replace the constant with the shared readout: `const ownerReadout = ownerHoursForState(state); if (ownerHourConflict(ownerReadout.ownerHoursUsed + ownerHours, ownerReadout.ownerHoursBudget)) return CAPACITY_EXCEEDED;` and add `workedHoursToday: Math.min(24, (ownerReadout.ownerHoursUsed + ownerHours))` to the returned `extendedSystems.wellbeing` (mirroring `hostAgritourism`). Keep the per-call sanity validation, but derive the budget from state.
- **Positive regression scenario:** after a 9-hour agritourism day (`workedHoursToday === 9`), a 2-hour `record_ancillary_income` call is rejected `CAPACITY_EXCEEDED` with `remainingOwnerHours: 1`.
- **Negative regression scenario:** two same-day off-farm calls of 4 hours each (8 total) both succeed and leave `workedHoursToday === 8`; a third 3-hour call is rejected.

## F18-06 — Medium — Retiring a digester leaves digestate inventory that can never be applied or sold, but stays in NAV

- **Evidence class:** `runtime-probed` (seed `1`, `probes/probe-18-biogas.ts`: after `settle_biogas_revenue` a 1,000 kg digestate lot remained in inventory across `retire_enterprise target=digester`; `apply_digestate` returned `PRECONDITION_FAILED`) + `source-verified`.
- **Where:** `src/farmbench/engine/diversified-enterprises.ts#retireDiversifiedEnterprise` (clears `digesters` and structures, not inventory); `src/farmbench/engine/diversified-enterprises.ts#applyDigestate` (returns `PRECONDITION_FAILED` when `digesters.length === 0`); `src/farmbench/engine/diversified-enterprises.ts#byproductSaleGate` (`digestate` → `NOT_SELLABLE`, consumed by `src/farmbench/tools/settlement-guard.ts`, `src/farmbench/engine/market-system.ts`, registry sale paths).
- **Mechanism:** digestate lots written by `settleBiogasRevenue` remain in `state.inventory` after retirement. `apply_digestate` refuses because no digester exists and every sale outlet refuses `digestate` via `byproductSaleGate`, so those lots are stranded in NAV forever.
- **Fix:** in `retireDiversifiedEnterprise` when `target === 'digester'`, write off remaining `digestate` lots (credit `inventory` and debit `losses`/`other_income` for their `valueCents`) and report `strandedDigestateKg`/`strandedDigestateCents` in the result data; alternatively allow `applyDigestate` to consume an existing digestate lot regardless of whether a digester still exists.
- **Positive regression scenario:** after settling biogas (1000 kg digestate) and retiring the digester, inventory contains no `digestate` lot and NAV drops by the written-off value; the result data reports the stranded amount.
- **Negative regression scenario:** retiring a digester with no digestate lot (or zero quantity) leaves inventory, ledger and NAV unchanged.

## F18-07 — Low — `harvest_dinner`'s published `maxHeadsPerDay` (24) is unreachable

- **Evidence class:** `runtime-probed` (seed `1`, `probes/probe-18-agritourism.ts`: with non-crop cover active, `harvest_dinner` 24 heads returned `CAPACITY_EXCEEDED` with `ownerHours: 10`, `maxOwnerHoursPerDay: 8`; 19 heads returned `OK`) + `source-verified` (`source-derived arithmetic`: 24 × 25 min = 600 min = 10 h).
- **Where:** `src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS.harvest_dinner` (`maxHeadsPerDay: 24`, `labourMinutesPerHead: 25`); `src/farmbench/engine/diversified-enterprises.ts#MAX_AGRITOURISM_OWNER_HOURS_PER_DAY` (8); `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` (owner-hours gate); `src/farmbench/engine/wellbeing-system.ts#SUSTAINABLE_DAILY_HOURS` (10).
- **Mechanism:** the maximum published headcount exceeds both the per-offering daily owner-hour limit (8 h → max 19 heads) and the shared sustainable day (10 h). A caller using the advertised ceiling receives `CAPACITY_EXCEEDED`.
- **Fix:** either set `AGRITOURISM_OFFERINGS.harvest_dinner.maxHeadsPerDay` to the bound implied by the day budget (e.g. 19 with an 8 h cap, or 18 for a clean margin) or reduce `labourMinutesPerHead`; keep the published band and the gate in step.
- **Positive regression scenario:** `offer_agritourism({offeringId:'harvest_dinner', heads: 19})` on a fresh day succeeds and stays under the 8 h limit.
- **Negative regression scenario:** `heads: 24` is rejected `CAPACITY_EXCEEDED` and the published `maxHeadsPerDay` equals the highest accepted headcount.

## F18-08 — Low — Decommissioning and resale components are not itemized before investment in the orientation reads

- **Evidence class:** `runtime-probed` (seed `1`, `probes/probe-18-orientation.ts`: `energyEconomics.solar` returned only `capitalCentsPerAcre`, `annualRevenueCentsPerAcre`, `paybackYears`, `navDeltaCentsPerAcre`; `get_upcoming_obligations` returned 1 item with no `accounts_payable` row) + `source-verified`.
- **Where:** `src/farmbench/tools/registry/diversification.ts#get_enterprise_status` (`energyEconomics` returns `capitalCentsPerAcre`, `annualRevenueCentsPerAcre`, `paybackYears`, `navDeltaCentsPerAcre`, no decommission/resale split); `src/farmbench/engine/diversified-enterprises.ts#energyNavDeltaCentsPerAcre`; `src/farmbench/engine/diversified-enterprises.ts#DIGESTER_ANNUAL_REVENUE_CENTS`; `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (does not include `accounts_payable`).
- **Mechanism:** an agent deciding whether to invest sees only the net `navDeltaCentsPerAcre`; the 10% decommission liability (`DIVERSIFIED_DECOMMISSION_SHARE`) is not shown before conversion, and `get_upcoming_obligations` omits `accounts_payable` where the liability sits. After conversion `get_enterprise_status` does expose per-site/digester `decommissionLiabilityCents` and NAV includes the payable, so this is a pre-investment discoverability gap rather than a missing liability.
- **Fix:** add `{ resaleShare: DIVERSIFIED_RESALE_SHARE, decommissionShare: DIVERSIFIED_DECOMMISSION_SHARE, decommissionLiabilityCentsPerAcre }` to `ENERGY_ECONOMICS` output in `get_enterprise_status`, and include a `payables` row (or the decommission liability) in the `get_upcoming_obligations` payload; optionally add `estimatedDecommissionCents` to `get_profit_levers` for the energy/digester levers.
- **Positive regression scenario:** a fresh `get_enterprise_status` exposes the decommission share and per-acre liability before any conversion; `get_upcoming_obligations` lists the `accounts_payable` balance as a payable.
- **Negative regression scenario:** with no energy site/digester, the decommission fields are zero and no phantom liability appears on the obligations wall.

---

## Re-verified non-findings / prior items

- **F18-01 (resolved, re-verified, `runtime-probed` seed `1`).** `src/farmbench/engine/diversified-enterprises.ts#retireDiversifiedEnterprise` discharges each retired asset's own decommission liability against `accounts_payable` (cash-gated via `cashAfterProceedsCents`) behind a `decommission-discharge:` once key before clearing `energySites`/`digesters`, structures and `field.energyUse`. `realizedProceedsCents` prices `structure.resaleValueCents` once. Probe: staged 10-acre solar convert booked 900,000 c `accounts_payable`; `retire_enterprise target=energy` returned `realizedProceedsCents: 5,400,000`, `decommissionCashPaidCents: 900,000`, `unpaidDecommissionCents: 0`, removed `ENERGY-0-1` and cleared `field.energyUse`; a repeat retire returned `NOT_FOUND`.
- **Power-export canonical/alias pair (non-finding, `runtime-probed` seed `1`).** `sell_power_export` is canonical (order 132.4) and `settle_power_export` is the registered alias (132.5); both call the same `settlePowerExportTool` → `settlePowerExport`, read `powerExportQuoteCents(state)` (never caller price/kWh), echo `ignoredArgs`, and share the `power-export-settlement:<year>:<sequence>` once key. Probes: after day-365 energy settlement, `sell_power_export` paid 64,956 kWh × 8 c = 519,648 c, and a following alias call returned `NOTHING_TO_SETTLE`; calling the alias first settled `OK` with `aliasOf: 'sell_power_export'`, echoed `ignoredArgs: ['priceCents','exportKwh']` for caller-supplied values, and left the canonical call with `NO_POWER_EXPORT`. There is no duplicate-settlement path.
- **Energy once-per-year and Night auto-settlement (non-finding, `runtime-probed` seed `1`).** `settleEnergyContracts` guards `clock.day >= ENERGY_SETTLEMENT_DAYS`, `lastSettledYearIndex` and `energy-settlement:` once keys; `settleEnergyAtYearEndNight` in `systems.ts` runs inside the `finance` tick slot on day 365 night and settles both the contract and the export meter. Probes: day-95 call returned `NOT_DUE`; day-365 call returned `OK` (519,648 c contracted, 64,956 kWh to the export meter); repeat returned `ALREADY_SETTLED`; year-1 day-365 call settled again (`OK`, 591,848 c, `operatingFraction: 1`); `end_phase` on day 365 evening rolled to year 1 day 1 morning with the energy site intact.
- **Land-enterprise payment double count (non-finding).** `landEnterpriseNavBucket` is exposed for audit only (`landEnterpriseReceivable` sits outside `computeNav`'s total formula); the annual payment is realized in cash.
- **Digestate/seed sale refusal (non-finding, `runtime-probed` seed `1`).** `byproductSaleGate` returns `NOT_SELLABLE` at every published sale outlet, so digestate cannot be minted into cash; `sell_product` on a digestate lot returned `VALIDATION_ERROR` (redirecting to crop-sale tools). The only remaining issue is the stranded-inventory case in F18-06.

## Notes

- Prior report contents in this folder were replaced; this run re-derived findings from the current tree only, using prior reports only as leads.
- Fixed-seed public-dispatcher probes on seed `1` were run in-memory (`probes/probe-18-*.ts`); no live model provider, `bun test`, or full check chain was run. Runtime evidence is recorded as `runtime-probed` and quoted with the exact probe label.
- Findings summary: 1 Critical (F18-09), 1 High (F18-02), 4 Medium (F18-03, F18-04, F18-05, F18-06), 2 Low (F18-07, F18-08). F18-01 is resolved and re-verified.

---

## Implementation status (2026-12-31)

All eight open findings (F18-02 .. F18-09) are **implemented and verified** in the current tree. New regression coverage lives in `tests/unit/engine/v6-diversified-ancillary-fixes.test.ts` (15 tests, all passing); existing suites that encoded the pre-fix contracts were updated to the corrected contract.

| ID | Severity | Status | Files and symbols changed | Evidence |
|---|---|---|---|---|
| F18-09 | Critical | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` — revenue leg posted only when `revenueCents > 0`, labour leg only when `labourCostCents > 0` | New tests "F18-09 …" (2): exhausted morning cap returns `OK` with `revenueCents: 0`, `ancillaryCapped: true`, no zero-amount posting, invariants pass; public `offer_agritourism` returns `OK`. Probe `probe-18-agritourism.ts` `PHASE_CAP_AFTERNOON` now `OK:0` instead of `HARNESS_ERROR` |
| F18-02 | High | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts#hostAgritourism` (cover gate moved after the day's `bookedHeads` sum and compared to `bookedHeads + heads`; `INSURANCE_REQUIRED` now reports `dailyHeadsTotal`, `bookedHeads`, `heads`, `liabilityCentsRequired`, `insuredHeadExemption`); `src/farmbench/engine/programs.ts` adds `AGRITOURISM_NO_COVER_HEADS_PER_DAY = 20` used by `nonCropCoverageForAgritourism` and the gate | New tests "F18-02 …" (2): 15 + 10 split with no policy is refused `INSURANCE_REQUIRED` (`dailyHeadsTotal: 25`, no new event/posting); with a non-crop policy both settle `OK`. `tests/unit/engine/p1-enterprise-arbitration.test.ts` day-budget test now carries a policy |
| F18-03 | Medium | Implemented and verified (intentional behavior change) | `src/farmbench/engine/diversified-enterprises.ts#energyConversionQuote` prices the whole field and adds `requestedAcres`; `#convertFieldToEnergy` data reports whole-field `acres`, `requestedAcres`, `staged: false`; `src/farmbench/tools/registry/diversification.ts#convert_field_to_energy` echoes `ignoredArgs: ['acres']` and documents the schema property; `src/farmbench/runner/lifecycle-drivers-environmental.ts` solar lens uses the whole-field hosted lease | New tests "F18-03 …" (2): `acres: 5` converts all 40 acres at whole-field capital; opening cash returns `INSUFFICIENT_FUNDS` with `requiredCents = 40 × 900,000`; `plant_field` still returns `FIELD_IS_ENERGY_SITE`. Staged-era expectations in `p0-energy-ecosystem-integrity.test.ts`, `solar-radiation-readiness.test.ts`, `enh-energy-lifecycle.test.ts`, `enh-energy-structure-sale.test.ts`, `enh-power-continuity.test.ts` updated to the whole-field contract |
| F18-04 | Medium | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue` adds the `NOT_DUE` gate on `ENERGY_SETTLEMENT_DAYS`; `src/farmbench/engine/systems.ts` adds `settleBiogasAtYearEndNight` inside the `finance` tick slot (same once-key discipline, `BIOGAS_AUTO_SETTLED` notice) | New tests "F18-04 …" (2): day-1 settlement is `NOT_DUE`, day-365 settles once (`ALREADY_SETTLED` replay); the year-end Night pass settles the contract once. Biogas-settlement tests in `diversified-enterprises.test.ts`, `energy-settlement.test.ts`, `enh-energy-lifecycle.test.ts`, `enh-energy-structure-sale.test.ts`, `p0-energy-ecosystem-integrity.test.ts`, `p1-settlement-economy.test.ts` now advance the clock to day 365 |
| F18-05 | Medium | Implemented and verified | `src/farmbench/tools/registry/finance.ts#record_ancillary_income` replaces the private 12 h ceiling with the shared `ownerHoursForState` budget (`ownerHoursBudget`, 10 h) and writes `wellbeing.workedHoursToday` on every successful path | New tests "F18-05 …" (2): a 9 h day rejects a 2 h call with `remainingOwnerHours: 1`; 4 h + 4 h accumulate to 8 h and a third 3 h call is refused. `tests/unit/tools/tier0-money-exploits.test.ts` and `tests/unit/engine/p1-ancillary-income.test.ts` adjusted to 5 h calls so the phase-cap/dominance assertions still reach their guard |
| F18-06 | Medium | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts#retireDiversifiedEnterprise` writes off remaining `digestate` lots on `target: 'digester'` (debit `losses` / credit `inventory`, balanced) and reports `strandedDigestateKg` / `strandedDigestateCents` | New tests "F18-06 …" (2): 1,500 kg / 3,000 c digestate becomes a write-off with no digestate left in inventory and the ledger balanced; a retirement with no digestate reports zeros |
| F18-07 | Low | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS.harvest_dinner.maxHeadsPerDay` 24 → 19 (8 h / 25 min per head = 19.2) | New test "F18-07 …": 19 heads is accepted, 24 is `CAPACITY_EXCEEDED`, and the published band equals the highest accepted headcount |
| F18-08 | Low | Implemented and verified | `src/farmbench/tools/registry/diversification.ts#get_enterprise_status` `energyEconomics` adds `resaleShare`, `decommissionShare`, `resaleValueCentsPerAcre`, `decommissionLiabilityCentsPerAcre`; `src/farmbench/tools/registry/finance.ts#get_upcoming_obligations` adds `accountsPayableCents` and a `payables` row for the `accounts_payable` balance | New tests "F18-08 …" (2): solar economics publish 0.1 / 0.6 shares and 90,000 / 540,000 c per acre; after `build_digester` the obligations payload lists 200,000 c of `accounts_payable` |

### Intentional behavior changes

- **F18-03**: `convert_field_to_energy` no longer stages a sub-area conversion. The cropping pipeline (`plant_field`, `harvest_field`, valuation and scoring) is full-field by contract, so a partial energy conversion could not leave the rest of the field croppable; the tool now converts the whole field, charges whole-field capital, echoes a supplied `acres` in `ignoredArgs`, and reports the actual `acres` and `requestedAcres`. `minStageAcres` / `minCapitalCents` / `affordableAcres` remain published as per-acre affordability diagnostics.
- **F18-05**: `record_ancillary_income` now refuses work past the shared 10-hour sustainable owner-day budget (a single 10–12 h call is refused), matching `hostAgritourism`.
- **F18-04**: `settle_biogas_revenue` refuses before `ENERGY_SETTLEMENT_DAYS`; earlier same-day settlements now require the year-end day or the Night pass.
- **F18-07**: the published `harvest_dinner` ceiling drops from 24 to 19 heads so the advertised band matches the enforced owner-hour gate.

### Verification commands run (2026-12-31)

```
bun test tests/unit/engine/v6-diversified-ancillary-fixes.test.ts           # 15 pass / 0 fail
bun test tests/unit/engine/diversified-enterprises.test.ts                 # 5 pass / 1 pre-existing fail (INSUFFICIENT_CASH alias)
bun test tests/unit/engine/p1-ancillary-income.test.ts                     # 2 pass / 0 fail
bun test tests/energy-settlement.test.ts tests/unit/engine/enh-energy-lifecycle.test.ts   # 11 pass / 0 fail
bun test tests/unit/engine/enh-energy-structure-sale.test.ts               # 3 pass / 0 fail
bun test tests/unit/engine/p0-energy-ecosystem-integrity.test.ts           # 11 pass / 1 pre-existing fail (power-export spoofed-price validation)
bun test tests/unit/engine/p1-settlement-economy.test.ts                   # 4 pass / 1 pre-existing fail (processing value)
bun test tests/unit/tools/tier0-money-exploits.test.ts                     # 4 pass / 0 fail
bun test tests/unit/engine/solar-radiation-readiness.test.ts               # 13 pass / 0 fail
bun test tests/unit/engine/enh-power-continuity.test.ts                    # 8 pass / 0 fail
bun test tests/unit/engine/p1-enterprise-arbitration.test.ts               # 7 pass / 3 pre-existing fails
bun test tests/unit/engine/waste-rumour-ancillary.test.ts                  # 10 pass / 1 pre-existing fail (canonical custom-offer rate)
bun test tests/unit/engine/custom-hire-operator-tools.test.ts              # 7 pass / 0 fail
bun test tests/unit/engine/wave-i-certifications-programs.test.ts          # 9 pass / 3 pre-existing fails (2 certification, 1 canonical rate)
bun test tests/unit/engine/a3-seed-rates.test.ts tests/unit/energy-fixes-weather.test.ts # 13 pass / 1 pre-existing fail
bun test tests/unit/energy-fixes-export.test.ts                            # 5 pass / 1 pre-existing fail (grid-down export quote)
bun test tests/unit/engine/weather-damage-to-panels-farmer.test.ts tests/unit/engine/w8-environmental-readiness.test.ts # 22 pass / 1 pre-existing fail
bunx biome check <touched files>                                            # 0 errors; pre-existing noShadow warnings only
bun prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer/probes/probe-18-agritourism.ts   # F18-02/09/07 no longer reproduce
bun prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer/probes/probe-18-ancillary.ts     # F18-05 no longer reproduces
bun prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer/probes/probe-18-biogas.ts        # F18-04 NOT_DUE observed
```

Pre-existing workspace failures unrelated to these findings (other in-flight changes): the `INSUFFICIENT_FUNDS → INSUFFICIENT_CASH` legacy alias in `tool-codes.ts`, `post_custom_offer` now rejecting caller `rateCents`/`units` (`VALIDATION_ERROR`), `settle_power_export` spoofed-price validation, a processing value-cent expectation, an event-catalog dormant-probability check, a till domain-rejection check, and contractor/community renegotiation checks. None were modified by this work.

### Notes

- `lat.md/enterprise-economics.md` updated for the daily cumulative cover gate, whole-field conversion, shared owner-hour budget and the biogas due-day/Night settlement.
- Golden/reference artifacts were not regenerated; no golden artifact is affected by these source fixes (no `bun run golden:update`, `reference:year` or `api:manifest` was run).
- Probe seeds and pre-fix results are preserved in the "Probe evidence" sections above; the reruns confirm the defects no longer reproduce.

