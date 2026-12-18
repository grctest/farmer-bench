# Findings and fixes — metered-export-outage-lien farmer (re-audit)

Source-verified against current `src/farmbench` on this re-run. No tests, check chain, live provider or fixed-seed dispatcher probe were run; no finding below is `runtime-probed`. Line numbers are current-source leads; the symbol is authoritative. The re-audit guard is honoured: the items below under "Resolved" are confirmed present and are **not** re-reported as open.

## Resolved since prior audit (do not re-report as open)

The target folder had no prior report; these are the cross-lens fixes named in the prompt's current implementation notes plus the resolved M104 items, re-checked against today's source.

| Prior item | Current evidence | Class |
|---|---|---|
| One authoritative `lienSaleGuard` on both export tool names | `sell_power_export` and `settle_power_export` both invoke `diversification.ts#settlePowerExportTool` (L307, L319); it calls `diversification.ts#powerExportLienBlock` (L108) → the single imported `lienSaleGuard` (`diversification.ts:39`, `lender.ts:844-849`). No divergent second guard. | source-verified |
| Shared `power-system.ts` Night carry | `power-system.ts#advancePowerNight` (L361-434) is the sole fuel/outage carry and is called once per Night from `automation.ts:859`. | source-verified |
| One-time metered settlement guard | `power-system.ts#powerExportSettlementOnceKey` (L621-626) + `hasLedgerOnceKey` check (L673-692) + `postLedgerEntry(..., onceKey)` (L703-716); replay returns `ALREADY_SETTLED`. | source-verified |
| M104-01 — `reportGridOutage` normalizes `cause` | `power-system.ts#reportGridOutage` L287-302: known-cause set, `unclassified` fallback, prior cause preserved on `extend`. | source-verified |
| M104-03 — pledge/release notices use `nextCreditSequence` | `finance-credit.ts:848` (pledge), `:929` (release), `:968-986` (`NOTICE-LIEN-RELEASE-...-...-${sequence}`). | source-verified |
| Generator registration constants present | `power-system.ts#GENERATOR_REGISTRATION_KW = 20`, `#GENERATOR_REGISTRATION_FUEL_L = 100` (L103-104), consumed by `tools/registry/infrastructure.ts:233-234`. | source-verified |

## Open findings — severity-ranked

Severity: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift. The prompt's re-audit note labels MEX-01/02/03 Low; they are kept at that rank. MEX-04 is a newly derived High gap. Counts: **Critical 0 · High 1 · Medium 0 · Low 5.**

---

### MEX-04 [High] — `settle_energy_contracts` posts pledged-site cash and credits the export meter with no lien gate

**Where:** `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`, order 132, `settle_energy_contracts` handler (L267-295); engine authority `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (L896-1080), cash posting L993-1013, meter credit L1062-1065. The guard that is bypassed is `powerExportLienBlock` (L82-95) / `src/farmbench/engine/lender.ts#lienSaleGuard` (L844-849).

**Why:** the two export names are correctly gated, but they are not the only sale outlet for a pledged export asset. `settle_energy_contracts` posts the on-farm contracted revenue to `cash`/`other_income` and credits the export meter for a converted site while that site's structure is pledged, with no `lienSaleGuard` call anywhere in the tool handler or engine function. The structure is pledgeable: `convertFieldToEnergy` registers it with `resaleValueCents = capital × DIVERSIFIED_RESALE_SHARE (0.6) > 0` (`diversified-enterprises.ts:800-810`), so `resolveCollateralValueCents` (`lender.ts:716-728`) resolves it and `pledge_collateral` accepts it. lat.md/enterprise-economics.md "Final energy settlement guards" advertises that `powerExportLienBlock` makes "a pledged site or meter ... [not] post cash before the release", and the diversification handler comment says "export cash is a sale of pledged collateral ... must obey the same release rule as every other sale outlet". Both are false for this outlet: an agent that pledges the site and calls `settle_energy_contracts` on day 365 banks cash and grows the meter before paying off or releasing the lien. That is an advertised-capability failure, a major compliance gap (collateral sale without consent), and economically exploitable. It is not a Critical money-mint: the posting is bounded by the site's actual generation and a once-per-year key.

**Exact fix:**
1. In `diversification.ts`, import `lienSaleGuard` (already imported at L39) and add a site-scoped guard inside the `settle_energy_contracts` handler before `settleEnergyContracts(...)` (L280): map `state.extendedSystems?.diversified?.energySites ?? []` to `lienSaleGuard(applications, site.id)` and, on the first blocked check, return `SALE_REQUIRES_LIEN_RELEASE` with `{ siteId, reason, enablingTool: check.enablingTool ?? 'pay_off_lien', ...noticeData }` and unchanged state. Do not rely on the caller for site ids.
2. Stronger form: move the check into `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` itself (the single kWh/cash authority) so no future registry can bypass it; accept `state` already passed at L896, derive the same `applications`, and fail closed before any `postLedgerEntry` or `creditPowerExportMeter`. Keep the tool-level code for agent feedback.
3. Update the comment at `diversification.ts:76-81` and lat.md/enterprise-economics.md#Final energy settlement guards to state the gate now covers `settle_energy_contracts` as well, or explicitly scope the claim to the two export tools and document the contracted-revenue carve-out if that is intended policy.
4. Add a once-aware check that the release marker was posted **before** the settlement year's posting (not merely before `sell_power_export`), so paying off after settlement does not retroactively bless the cash.

**Positive regression scenario:** convert a field to solar, `pledge_collateral {collateralId:'ENERGY-0-...'}` against an operating line, then call `settle_energy_contracts` on day 365 while still pledged → `SALE_REQUIRES_LIEN_RELEASE` naming the site id and `pay_off_lien`, no cash posting and no meter credit; after `pay_off_lien` → `release_lien`, the same call posts exactly one contracted-revenue entry and credits the meter once.

**Negative regression scenario:** an unpledged energy site settles normally (no false block); a site pledged then released in a prior year settles again in the next year under a fresh once key; two calls on the same pledged site both refuse without incrementing any ledger or meter state (non-destructive replay).

**Evidence class:** source-verified.

---

### MEX-01 [Low] — `generatorUsable` accepts a generator with no `generator_auto_transfer` asset

**Where:** `src/farmbench/engine/power-system.ts#generatorUsable` (L137-157), fail-open branches L148-152. Read by `powerAvailable` (L233-242), `derivePowerAvailabilityFactor` (L193-213) and `advancePowerNight` (L370).

**Why:** after checking `power.autoTransfer`, kW, fuel and the infrastructure factor, the function returns `true` when `automationAssets === undefined` or when no asset of kind `generator_auto_transfer` is installed (L149-152). A power seam with kW/fuel/autoTransfer but no physical transfer-switch asset is treated as live backup, so a generator installed through any path other than `buyAutomationAsset` (which does install the asset, `automation-assets.ts:232-239`) carries load and burns fuel without the switch. The default path is safe, so this is a latent validation/helper drift.

**Exact fix:**
1. In `generatorUsable`, replace the two `return true` branches with a closed test: require at least one asset with `kind === 'generator_auto_transfer'`, `conditionPct > GENERATOR_FAILED_CONDITION_PCT` (or `> 0`, matching `AUTOMATION_ASSET_EFFECTS`), else return `false`.
2. Keep the no-seam case (`power === undefined`, L139) returning `false` as today; do not let a missing seam imply backup.
3. Add a unit-level invariant (source-level, not run here) in `power-system.ts` that `installGenerator` is only reachable from `buyAutomationAsset`, or gate `installGenerator` itself on the presence of the asset so no helper can fabricate capacity.

**Positive regression scenario:** build a state with `power = {gridUp:false, generatorKw:20, generatorFuelL:100, autoTransfer:true}` and no automation assets → `powerAvailable === false`, Night automation records `power_unavailable`, `advancePowerNight` burns no fuel.

**Negative regression scenario:** the same state with a serviced `generator_auto_transfer` asset → `generatorUsable === true`, chores execute, 1 L/night is burned; a failed-asset (condition ≤ 20) or sold-asset state stays unusable.

**Evidence class:** source-verified.

---

### MEX-02 [Low] — the export meter accrues while the grid is down

**Where:** `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (L1014-1065, meter credit at L1062-1065) → `src/farmbench/engine/power-system.ts#creditPowerExportMeter` (L524-565). Contrast the gated advisory helper `creditStandalonePowerSurplus` → `standalonePowerSurplusKwh` (L568-595, grid check L573-580).

**Why:** `creditPowerExportMeter` has no `gridUp` predicate. Its only posting caller credits the whole site-year export share whenever `settleEnergyContracts` runs, including when `power.gridUp === false` (a 3-day outage can cover the day-365 settlement due date). `settlePowerExport` correctly refuses to cash during an outage (GRID_DOWN, L659-669), so the balance is not immediately monetised, but it is recorded as earned export energy and becomes cashable once the grid returns. The design intent (lat.md/machinery-labor.md: "Export metering survives outages ... while a live meter stays intact") is that the balance *persists*, not that it *grows*. The safe helper that checks `gridUp` has no production caller, so the only live accrual path is the ungated one. Materially misleading state and a deferred-revenue leak; bounded, hence Low.

**Exact fix:**
1. In `creditPowerExportMeter` (or at the call site `diversified-enterprises.ts:1063-1065`), gate on grid availability: only credit when `state.extendedSystems?.power?.gridUp !== false`. On an outage, leave `exportMeterKwh` and `exportCreditSequence` unchanged and add a bounded `EXPORT_METER_PAUSED` notice with `enablingTool:'get_power_status'`.
2. Better: derive the accruable export kWh through the already-gated `standalonePowerSurplusKwh(state, exportKwh)` before crediting, so one grid/availability authority serves both the advisory preview and the real posting.
3. Keep `settlePowerExport`'s GRID_DOWN guard as the settlement-side backstop; do not remove the meter balance on an outage (survival is intended).

**Positive regression scenario:** a 3-day outage spans day 365; `settle_energy_contracts` posts the contracted on-farm revenue but the export meter stays at its prior value and a `EXPORT_METER_PAUSED` notice appears. After the grid returns, the meter credits the export kWh and `sell_power_export` cashes it once.

**Negative regression scenario:** a normal grid-up day-365 settlement credits the meter and settles as today; an outage that ends before day 365 leaves no residue; the advisory `standalonePowerSurplusKwh` still returns 0 while down.

**Evidence class:** source-verified.

---

### MEX-03 [Low] — the `power_export` lien branch is unreachable

**Where:** `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock` (L87, the `'power_export'` literal in the guarded id list); `src/farmbench/engine/lender.ts#resolveCollateralValueCents` (L706-741); `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral` (L830-845).

**Why:** `powerExportLienBlock` checks `['power_export', ...energySiteIds]`, but `pledge_collateral` refuses any id that `resolveCollateralValueCents` cannot resolve to a real machine, structure or warehoused lot. `'power_export'` is a meter label, not any of those, so it always returns `UNKNOWN_COLLATERAL` and no `lien:pledge:power_export` marker can be written through the public tool. The first guarded entry is dead; only the concrete converted-site ids (structures) can actually trigger the block. lat.md/enterprise-economics.md says the gate "checks `lienSaleGuard` against `power_export` and every converted energy-site id", which overstates the reachable surface. Low: the site-id branch covers the real asset, so the lien gate is not inert.

**Exact fix:**
1. Either make the meter id pledgeable — add a resolve branch in `resolveCollateralValueCents` for `collateralId === 'power_export'` that returns a bounded value from `powerExportQuoteCents(state)` (e.g. the outstanding meter credit) and require a warehouse-receipt-like artifact; or
2. Remove `'power_export'` from the guarded id list in `powerExportLienBlock` (L87) and correct the design doc, keeping the guard strictly on converted energy-site ids. This is the honest minimal fix because the site structure is the actual collateral; prefer it unless meter-id pledging is a desired feature.
3. Add an assertion that every id passed to `lienSaleGuard` from `powerExportLienBlock` is pledgeable, so a future label cannot silently introduce another dead branch.

**Positive regression scenario:** with a converted site pledged, `sell_power_export`/`settle_power_export` refuse with `SALE_REQUIRES_LIEN_RELEASE` naming the site id (the reachable branch); after release they settle.

**Negative regression scenario:** `pledge_collateral {collateralId:'power_export'}` returns `UNKNOWN_COLLATERAL` in both the current and fixed tree (fix option 2), with no marker written; a site-structure pledge still succeeds. Under fix option 1, the same call would succeed and then both export names would block — the regression test should pin whichever option is chosen.

**Evidence class:** source-verified.

---

### MEX-05 [Low] — lien block hardcodes `release_lien`, discarding `lienSaleGuard`'s correct first enabling tool

**Where:** `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock` (L91-94, hardcoded `enablingTool: 'release_lien'`); `src/farmbench/engine/lender.ts#lienSaleDecision` (L856-871, computes `pay_off_lien` until a payoff is posted, then `release_lien`); `src/farmbench/tools/registry/finance-credit.ts#release_lien` (L930-940, `PAYOFF_REQUIRED`).

**Why:** `lienSaleGuard` already returns the correct immediate enabling tool in `check.enablingTool`, but `powerExportLienBlock` overwrites it with `release_lien`. On a freshly pledged export site with no payoff, the agent is told to call `release_lien`, which refuses with `PAYOFF_REQUIRED` and only then names `pay_off_lien` — an avoidable extra hop. Other outlets use the correct two-step hint (`lienSaleStatusForLot`, `lender.ts:867-869`; lat.md/finance.md and lat.md/land-water.md both document `pay_off_lien` then `release_lien`). Material agent friction and document drift; the path is still recoverable, hence Low.

**Exact fix:**
1. In `powerExportLienBlock`, replace the literal `'release_lien'` with `blocked.enablingTool ?? 'release_lien'` so the guard's decision is preserved.
2. Add the site id and the `payoffReady` flag to the returned data so observation can explain the two-step path.
3. Update lat.md/enterprise-economics.md#Final energy settlement guards to say the enabling tool is `pay_off_lien` until a payoff is posted, then `release_lien`.

**Positive regression scenario:** pledge a converted site without payoff; `sell_power_export` returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool:'pay_off_lien'`; after `pay_off_lien` the same call returns `enablingTool:'release_lien'`; after `release_lien` it settles.

**Negative regression scenario:** an unpledged site returns `OK` with no enabling tool; an already-released site is not blocked; a pledge with payoff already posted but release missing reports `release_lien` (not `pay_off_lien`).

**Evidence class:** source-verified.

---

### MEX-06 [Low] — observation/status hardcode `settle_power_export` as enabling tool even when grid down or pledged

**Where:** `src/farmbench/engine/observe-views.ts` `energyExport` slice (L1790-1800, `enablingTool: 'settle_power_export'` at L1799); `src/farmbench/tools/registry/operations.ts#get_power_status` (`enablingTool: 'settle_power_export'` at L1030, and the standalone-surplus hint at L1036); `get_enterprise_status` site rows always advertise `settle_energy_contracts` (`diversification.ts:474,502`) even after `lastSettledYearIndex` is set.

**Why:** the observation slice appears whenever `exportableKwh > 0`, regardless of grid state, pledge state or lien release. During an outage that call returns `GRID_DOWN`/`PRECONDITION_FAILED`; while pledged it returns `SALE_REQUIRES_LIEN_RELEASE`. The agent is pointed at a tool that cannot succeed and is not told the next enabling tool — contrary to the "Observable and recoverable" gate (§3). The status tool's `note` at L1039 correctly explains the standby/fuel relationship, but its enabling hint is still unconditional. Low: state is honestly disclosed elsewhere; only the hint is stale.

**Exact fix:**
1. Derive `energyExport.enablingTool` from persisted state: `'get_power_status'` / `'refuel_generator'` when `power.gridUp === false`; `'pay_off_lien'` or `'release_lien'` from `lienSaleGuard` when a collateral id is pledged; `'sell_power_export'` only when grid up and no block.
2. In `get_power_status`, compute the same hint from `powerAvailable`, `gridUp` and the lien guard instead of the literal at L1030; emit `settlementBlocked` and `lienStatus` fields.
3. In `get_enterprise_status`, advertise `settle_energy_contracts` only when `site.lastSettledYearIndex !== state.clock.yearIndex`, or return `ALREADY_SETTLED` as the row's status.

**Positive regression scenario:** with a positive meter and an active outage, the `energyExport` slice names `get_power_status`/`refuel_generator`; with a pledge it names `pay_off_lien`; with grid up and released it names `sell_power_export`.

**Negative regression scenario:** a zero meter produces no `energyExport` slice; a site settled this year no longer advertises `settle_energy_contracts`; no observation names a placeholder or non-provider-visible tool.

**Evidence class:** source-verified.

---

## Ranking summary

| ID | Severity | Core-loop effect |
|---|---|---|
| MEX-04 | High | Pledged site posts cash and grows the export meter before release — advertised lien guard bypassed at the primary cash outlet. |
| MEX-01 | Low | Latent fail-open lets a switchless generator carry load. |
| MEX-02 | Low | Export meter accrues during an outage, then becomes cashable after recovery. |
| MEX-03 | Low | One of two guarded collateral ids can never be pledged. |
| MEX-05 | Low | Wrong first enabling tool on a blocked export. |
| MEX-06 | Low | Stale enabling-tool hints in observation/status. |

No Critical, Medium or harness-crash finding was derived. No finding relies on a runtime probe.
