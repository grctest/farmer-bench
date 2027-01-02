# Findings and fixes

Re-derived from current source on 2026-12-29. All findings are **source-verified**;
no finding is `runtime-probed`. Prior IDs F1–F8 are retained for continuity and were
re-checked against the current tree.

## Verified resolved (not re-reported)

- Feedstock gate `DIGESTER_MIN_HEAD` (100) at build and settlement
  (`diversified-enterprises.ts:1336,1484`).
- Single live digester and once-only capital/decommission booking
  (`:1360-1425`).
- `byproductSaleGate('digestate')` blocks relabelling at every sale outlet
  (`:332-359`; callers listed in stage 3).
- `DIGESTATE_HANDLING_COST_CENTS_PER_KG` is the exported authority (`:324`).
- `sell_power_export`/`settle_power_export` apply the lien gate and ignore caller
  price/kWh (`diversification.ts:126-173`).

---

## F1 — Retire + rebuild settles twice in one year and duplicates the digestate lot id (High)

**Where:** `src/farmbench/engine/diversified-enterprises.ts#nextDiversifiedAssetId`
(`:558-570`), `#diversifiedLifecycleKey` (`:520-522`), `#settleBiogasRevenue`
(`:1506-1511`, `:1580`), `#retireDiversifiedEnterprise` (`:1798-1810`);
`src/farmbench/engine/state/invariants-foundation.ts:139-176` (no inventory id
uniqueness check).

**Observed:** `nextDiversifiedAssetId` scans only the live `current.digesters` list.
After `retire_enterprise` empties it, a later-day rebuild reuses id
`DIGESTER-<year>-1`. `diversifiedLifecycleKey` includes `installedDay`, so the second
`biogas-settlement:` once key differs, `lastSettledYearIndex` is unset, and
`settleBiogasRevenue` pays another full `DIGESTER_ANNUAL_REVENUE_CENTS` in the same year.
The new lot id `DIGESTATE-DIGESTER-<year>-1-<year>` collides with the first lot id; the
inventory invariant does not reject duplicates and `consumeInventoryQuantity` resolves by
first id match.

**Fix:** make the id allocator use a persisted monotonic sequence or include retired ids
(thread the prior digester through a retirement tombstone/sequence on
`DiversifiedEnterprisesState`), and key the settlement once-check on
`<digesterId>:<yearIndex>` plus the retained sequence. Add an inventory id-uniqueness
assertion in `assertInventorySeams`. Reject a duplicate `digestate` lot id in
`settleBiogasRevenue`.

**Positive regression:** build day 10, settle, retire day 20, rebuild day 30, settle
again → second settlement returns `ALREADY_SETTLED`, no second lot id exists, and total
biogas cash for the year is 1,000,000c.
**Negative regression:** a fresh build in a new year (next `yearIndex`) still settles once
with a new lot id.

---

## F2 — Digestate credits nitrogen only and its kg/ha rate grows with field size (High)

**Where:** `src/farmbench/engine/diversified-enterprises.ts#applyDigestate`
(`:1866-1903`).

**Observed:** `appliedKg = min(lot.quantity, max(1, round(field.acres)))` and
`nitrogenKgHa = max(1, round(appliedKg × 0.075))`. The number is an absolute total, not
divided by field acres: a 40-acre field gets 3 kg/ha, a 200-acre field gets 15 kg/ha, and
a 1-acre field gets the 1 kg/ha floor. Only `{ nitrogenKgHa }` is passed to
`applyNutrients`; `phosphorusKgHa` and `potassiumKgHa` are never credited.

**Fix:** add a published digestate N/P/K analysis and per-ha rate constant (e.g.
`DIGESTATE_N_KG_PER_HA`, `DIGESTATE_P_KG_PER_HA`, `DIGESTATE_K_KG_PER_HA`) and apply
`{ nitrogenKgHa, phosphorusKgHa, potassiumKgHa }` capped by the lot's available mass.
Derive the applied mass from the rate × `field.acres`, independent of the field-size
shortcut.

**Positive regression:** applying the same lot mass to a 40-acre and a 200-acre field
produces the same kg/ha for N/P/K and consumes proportional lot quantity.
**Negative regression:** with no lot, no nutrient is credited (existing
`NO_DIGESTATE_INPUT` path).

---

## F3 — `applyDigestate` bypasses the shared manure setback and winter-spread gates (High)

**Where:** `src/farmbench/engine/diversified-enterprises.ts#applyDigestate`
(`:1822-1931`); shared gates in
`src/farmbench/engine/manure-application.ts#manureSetbackCheck` (`:722`),
`#isWithinProvisionalWinterManureBan` (`:119`),
`#manureWinterSpreadAssessment` (`:281`).

**Observed:** `applyDigestate` validates digester presence, field existence, energy-site
status, same-day duplicate and lot presence, then directly calls `applyNutrients`. It
never calls the manure setback or winter check, records no violation, and applies no
efficacy cut. `apply_manure` and `applyFinishedCompost` enforce them.

**Fix:** route digestate through the same gates as `apply_manure` (setback check from the
field's water/well/house distances, the winter window from `state.clock`, and any
state-issued `manureVarianceActive`; never a caller boolean), and record the resulting
violation/efficacy outcome in the same shape.

**Positive regression:** applying digestate on a winter-ban day (day 300) returns the same
violation/efficacy outcome as `apply_manure` and persists it.
**Negative regression:** applying outside the ban and outside all setbacks records no
violation; a caller-supplied exemption flag is ignored.

---

## F4 — `settle_biogas_revenue` reports gross cash while actual cash changes net (Low)

**Where:** `src/farmbench/tools/registry/diversification.ts:391-416` (override of
`revenueCents` / `flatCashCents`); engine returns `annualRevenueCents - digestateCostCents`
at `diversified-enterprises.ts:1583`.

**Observed:** the tool overrides `revenueCents` with `DIGESTER_ANNUAL_REVENUE_CENTS`
(1,000,000) and also sets `flatCashCents` to 1,000,000, while the engine actually debits
cash for the digestate production basis (`valueCents`) and handling (`costCents`). Actual
cash movement at 100 head is `1,000,000 − 2,000 − 1,000 = 997,000c`. The published
`revenueCents` disagrees with both the engine value and the ledger.

**Fix:** do not overwrite `revenueCents`; publish `grossAnnualRevenueCents`,
`digestateCashCostCents`, and `netCashCents` separately. Keep one authority for the cash
leg.

**Positive regression:** at 100 head, `netCashCents === 997,000` and equals
`finance.cashCents(after) − finance.cashCents(before)`.
**Negative regression:** a caller `amountCents` cannot change the reported or posted
amount.

---

## F5 — Wrong `enablingTool` and missing digestate observation/alert (Low)

**Where:** `src/farmbench/tools/registry/diversification.ts:582-600` (`digesterStatus`);
`src/farmbench/engine/observe-views.ts:2633-2678` (`energyExport.digesters`);
`src/farmbench/engine/observe-alerts.ts` (no digestate alert).

**Observed:** `enablingTool` is `buy_livestock` whenever no digester exists, even when
`gateMet === true` (should be `build_digester`), and once installed it is always
`settle_biogas_revenue`, never `apply_digestate` when a positive digestate lot exists.
The `energyExport` slice omits digestate lots and always advertises
`settle_biogas_revenue`. There is no observation alert for a pending digestate lot.

**Fix:** resolve the hint in order: no digester → `gateMet ? 'build_digester' :
'buy_livestock'`; installed and a positive digestate lot → `'apply_digestate'`; else
`'settle_biogas_revenue'`. Add the digestate lot list to the observation slice and an
alert naming `apply_digestate`.

**Positive regression:** at 150 head with no digester, status returns `build_digester`;
after settlement, status and alert name `apply_digestate`.
**Negative regression:** at 60 head and no lot, status keeps `buy_livestock`; with no
digestate lot, the installed hint stays `settle_biogas_revenue`.

---

## F6 — Hardcoded lien enabling tool on retirement and stale `power_export` guard doc (Low)

**Where:** `src/farmbench/engine/diversified-enterprises.ts#retireDiversifiedEnterprise`
(`:1660-1674`); `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock`
(`:84-100`); `lat.md/enterprise-economics.md#Final energy settlement guards`.

**Observed:** retirement always returns `enablingTool: 'pay_off_lien'` even when a payoff
has already been posted and the shared guard would say `release_lien`. The docs say the
export lien gate checks `power_export` as well as energy sites; current code checks only
energy sites because the meter is not a pledgeable structure.

**Fix:** use `lienSaleGuard(...).enablingTool` from the first blocked id in retirement.
Correct the `lat.md` sentence to state that the gate checks each converted energy-site id
(and that the enabling tool is `pay_off_lien` until payoff, then `release_lien`).

**Positive regression:** pledge an energy site, pay off the lien, retire → refusal names
`release_lien`.
**Negative regression:** with no payoff, the same refusal names `pay_off_lien`.

---

## F7 — Settlement debits cash for digestate costs without a funds check (Low)

**Where:** `src/farmbench/engine/diversified-enterprises.ts#settleBiogasRevenue`
(`:1520-1579`).

**Observed:** the production-basis and handling postings credit `cash` without checking
`state.finance.cashCents`, unlike `buildDigester` (`:1364`) and
`retireDiversifiedEnterprise` (`:1718`). A zero-cash farm can drive cash negative by
`2 × digestateKg` (2,000c at 100 head) inside one successful settlement.

**Fix:** either charge the digestate basis/handling only up to available cash or guard
the whole settlement with the same `INSUFFICIENT_FUNDS` shape and an enabling tool.

**Positive regression:** with cash below the digestate cost, the settlement returns
`INSUFFICIENT_FUNDS` and posts nothing.
**Negative regression:** with sufficient cash, settlement posts the same balanced entries.

---

## F8 — `digesterNavDeltaCents` misstates the one-season NAV horizon (Low)

**Where:** `src/farmbench/engine/diversified-enterprises.ts#digesterNavDeltaCents`
(`:1297-1306`); returned by `buildDigester` (`:1343,1453`).

**Observed:** the function returns
`1,000,000 + 1,200,000 − 2,000,000 − 200,000 = 0`, omitting the digestate handling cost
and the inventory value write-off when the lot is applied. Actual NAV after
build → settle → apply is `−(digestateValueCents + digestateHandlingCostCents)` =
−3,000c for 100 head. The horizon is unnamed (one season vs immediate).

**Fix:** make the delta state-derived (`digesterOneSeasonNavDeltaCents(head)`) and
subtract the handling cost plus the applied digestate value; publish the immediate
build-only delta separately and remove the horizon ambiguity.

**Positive regression:** at 100 head, `computeNav(after chain) − computeNav(before)`
equals the published one-season delta (within rounding).
**Negative regression:** the herd gate still refuses below 100 and no delta is reported
as positive.

---

## F9 — Boundary validation gaps on the two argument-bearing tools (Low)

**Where:** `src/farmbench/tools/registry.ts:505-628` (`REQUIRED_TOOL_ARGS`);
`tools/registry/diversification.ts:386-417` (`settle_biogas_revenue`).

**Observed:** `apply_digestate` is absent from `REQUIRED_TOOL_ARGS`, so an empty call
reaches the engine and returns `UNKNOWN_FIELD` instead of `VALIDATION_ERROR` naming
`field_id`. `settle_biogas_revenue` has no `ignoredArgs` echo, so a caller-supplied
`amountCents` passes the domain validation schema and is silently ignored.

**Fix:** add `apply_digestate: [['fieldId', 'field_id']]` to `REQUIRED_TOOL_ARGS`; add an
`IGNORED_DIGESTER_PRICE_ARGS` echo (or document the keys) on `settle_biogas_revenue`.

**Positive regression:** an empty `apply_digestate` call returns `VALIDATION_ERROR` with
path `/field_id`; `settle_biogas_revenue({amountCents: 1})` returns the state amount and
echoes `ignoredArgs`.
**Negative regression:** the posted amount stays `digester.annualRevenueCents` regardless
of caller values.

---

## F10 — Due-day and opportunity availability drift around the herd gate (Low)

**Where:** `src/farmbench/tools/registry/diversification.ts:584` (`settlementDueDay:
365`); `src/farmbench/engine/profit-opportunities.ts:586-587` (`digester` available
predicate).

**Observed:** `settlementDueDay` is hardcoded 365 and no tool enforces it (settlement is
allowed any day). `opportunityAvailable` for `digester` returns true when
`state.livestock.length > 0 || state.fields.length > 0`, so the opening 60-head farm is
told the digester is available while `build_digester` returns `SCALE_NOT_MET`.

**Fix:** derive the due day from a published constant or rename to
`settlementCadence: 'once-per-year'`; use the real head gate
(`head >= DIGESTER_MIN_HEAD`) in the opportunity predicate and report
`headShortfall`.

**Positive regression:** with 60 head, `get_profit_levers` reports the digester
unavailable with `headShortfall: 40`; with 150 head it is available.
**Negative regression:** no tool call is gated on a hidden due-day that the status does
not disclose.

---

## Severity rationale

- **High (F1–F3):** F1 mints a second full annual payment and corrupts inventory identity;
  F2/F3 break the nutrient result and skip the shared manure compliance framework.
- **Low (F4–F10):** readout, observation, boundary and schema drift; none independently
  mints or blocks the core chain.

---

## Implementation status

Implemented and verified against the current tree on 2027-01-02. Prior remediation in
the shared tree had already landed several of these (unique asset sequence, setback
gates, enabling-tool hints, validation, due-day and opportunity gate); every finding
below is confirmed enforced by source and a regression test.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 — retire+rebuild double settlement / duplicate digestate lot id | High | Implemented and verified | `src/farmbench/engine/diversified-enterprises.ts` `settleBiogasRevenue` (farm-year ledger once-key guard + duplicate digestate-lot-id reject); prior `nextDiversifiedAssetOrdinal` / `digesterSequence` retained; `state/invariants.ts#assertUniqueIds` (existing) rejects duplicate inventory ids | `tests/unit/entity-readiness/seams-manure-digester-power-nutrient.test.ts` → "F1: retire + rebuild in one crop year cannot settle twice" (second settlement returns `ALREADY_SETTLED`, no new lot, cash unchanged) and "F1: the state invariant rejects duplicate inventory lot ids" |
| F2 — digestate N only / field-size kg/ha | High | Implemented and verified | `diversified-enterprises.ts`: added `DIGESTATE_PHOSPHORUS_KG_PER_KG`, `DIGESTATE_POTASSIUM_KG_PER_KG`; `applyDigestate` now applies N/P/K through `applyNutrients` and publishes `phosphorusKgHa`/`potassiumKgHa`. Per-hectare rate already derived from applied mass in current source | `seams-manure-digester-power-nutrient.test.ts` → "F2: digestate credits N, P and K at a field-size-independent rate" (same kg/ha on 40 ac and 200 ac fields; soil P/K rise matches data) |
| F3 — shared manure setback/winter gates | High | Implemented and verified | `applyDigestate` runs `manureSetbackCheck` / `isWithinProvisionalWinterManureBan` / `manureVarianceActive`, records violations, halves efficacy (already in tree) | `tests/unit/biogas-entity-readiness-fixes.test.ts` (F-BG-02 ×3) — pass |
| F4 — gross vs net settlement readout | Low | Implemented and verified | `settleBiogasRevenue` publishes `grossRevenueCents`, `digestateCashCostCents`, `netCashCents`; tool spreads them without overwriting the cash leg (already had `netCashCents`; added `digestateCashCostCents`) | `seams-manure-digester-power-nutrient.test.ts` → "F4: settlement publishes net cash equals the real cash move" |
| F5 — enabling tool / digestate observation / alert | Low | Implemented and verified | `tools/registry/diversification.ts#digesterStatus` resolves no digester → `build_digester` when gate met; installed + lot → `apply_digestate`; observation slice + alert (already in tree) | `biogas-entity-readiness-fixes.test.ts` F-BG-03/F-BG-04 — pass |
| F6 — hardcoded lien enabling tool on retirement | Low | Implemented and verified | `retireDiversifiedEnterprise` derives `enablingTool` from `lienSaleGuard(applications, id)` for the first blocked collateral (was hardcoded `pay_off_lien`). Doc claim about `power_export` guard matches current code | `seams-manure-digester-power-nutrient.test.ts` → "F6: retirement lien refusal uses the shared guard enabling tool" (`pay_off_lien` before payoff, `release_lien` after) |
| F7 — no cash guard on settlement | Low | Implemented and verified | `settleBiogasRevenue` refuses with `INSUFFICIENT_FUNDS` before any posting when `finance.cashCents < digestateValueCents + digestateHandlingCostCents` (`enablingTool: borrow_operating_line`) | `seams-manure-digester-power-nutrient.test.ts` → "F7: settlement refuses and posts nothing when cash is short" (tool code `INSUFFICIENT_CASH`) |
| F8 — horizon-ambiguous NAV delta | Low | Implemented and verified | `digesterNavDeltaCents` documented as immediate build delta; added `digesterOneSeasonNavDeltaCents(head)`; `buildDigester` and `digesterStatus` publish both | `seams-manure-digester-power-nutrient.test.ts` → "F8: one-season NAV delta matches the real build->settle->apply move" (equals `computeNav(after) − computeNav(before)`) |
| F9 — boundary validation gaps | Low | Implemented and verified | `tools/registry.ts#REQUIRED_TOOL_ARGS` includes `apply_digestate: [['fieldId','field_id']]`; `settle_biogas_revenue` schema + `ignoredArgs` echo (already in tree) | `biogas-entity-readiness-fixes.test.ts` F-BG-06 ×2 — pass |
| F10 — due-day / opportunity drift | Low | Implemented and verified | `settlementDueDay = ENERGY_SETTLEMENT_DAYS` enforced with `NOT_DUE`; `profit-opportunities.ts` digester predicate uses `totalHerdHead >= DIGESTER_MIN_HEAD` and reports `headShortfall` (already in tree) | `biogas-entity-readiness-fixes.test.ts` F-BG-05; `biogas-sales-readiness.test.ts` F5 — pass |

### Intentional behaviour changes

- A digester retired and rebuilt in the same crop year can no longer collect a second
  biogas contract payment; the farm-level year check returns `ALREADY_SETTLED`.
- Settlement now fails closed with `INSUFFICIENT_FUNDS` (tool `INSUFFICIENT_CASH`) when
  pre-settlement cash cannot cover the digestate production basis plus handling cost.
- `apply_digestate` credits phosphorus and potassium alongside nitrogen, and the
  published `digesterStatus` distinguishes `immediateNavDeltaCents` from
  `oneSeasonNavDeltaCents`.

### Shared-tree blockers observed (not introduced by this seam)

While running the narrowest related suites, three pre-existing failures from unrelated
concurrent work were observed and left untouched:
`tests/unit/engine/enh-energy-lifecycle.test.ts` and
`tests/unit/engine/p0-energy-ecosystem-integrity.test.ts` assert
`NO_POWER_EXPORT` but current power-export code returns `ALREADY_SETTLED`;
`tests/unit/tools/registry-inventory.test.ts` reports two extra registered tools beyond
its canonical union. These are outside the digester seam and are not caused by the
changes above.

