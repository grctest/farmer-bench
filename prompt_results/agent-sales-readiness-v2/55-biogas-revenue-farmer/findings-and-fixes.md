# Findings and fixes - biogas revenue

Severity: Critical / High / Medium / Low. Evidence labels: **code** (file/symbol pair with live-caller chain), **probe** (fixed seed `'1'` dispatcher probe on the canonical opening, see [probe-evidence.md](probe-evidence.md)), **artifact** (committed reference artifact).

Summary: 15 findings - 3 High, 6 Medium, 6 Low. No Critical.

---

## High

### BR-01 (High) - Herd and power gates end at construction; settlement pays with zero herd and no power

- **Evidence (code):** `src/farmbench/engine/diversified-enterprises.ts#buildDigester` checks head (`:1127-1139`) and `powerAvailable` (`:1140-1150`), but `#settleBiogasRevenue` (`:1259-1386`) never re-checks either. `digestateKg = Math.max(1, head * 10)` (`:1280`) is the only use of the herd. No manure pool is debited.
- **Evidence (probe, seed 1):** after retiring all livestock, `settle_biogas_revenue` returned `OK` with `feedstockHead: 0`, `digestateKg: 1`, cash +999,997. With 100 head it paid the same 1,000,000 gross. `build_digester` during a grid outage was refused (`PRECONDITION_FAILED`, `power_unavailable`), but the installed digester would still settle during that outage.
- **Docs:** `lat.md/enterprise-economics.md#Diversified enterprises` says `buildDigester` gates on herd size; `lat.md/land-water.md#Farm utilities` makes power availability the gate.
- **Impact:** the annual revenue is not governed by the state that justifies it, so the "herd-size and power-gated digester" is gated only on the day of purchase. A zero-herd farm still collects $10,000/year.
- **Fix:** in `settleBiogasRevenue` (before the once-key check), refuse with `SCALE_NOT_MET` when `head < DIGESTER_MIN_HEAD` and `PRECONDITION_FAILED`/`power_unavailable` when `!powerAvailable(state)`, or explicitly document the asset as an unconditional flat contract and remove the herd-gate claim. Also debit a manure pool (`removeManureFromPool` + `drawManureFromStorage`) if the feedstock story is kept.

### BR-02 (High) - `retire_enterprise` bypasses the lien guard for pledged digester/energy structures

- **Evidence (code):** `src/farmbench/tools/registry/diversification.ts#retire_enterprise` (`:663-724`) calls `retireDiversifiedEnterprise` (`src/farmbench/engine/diversified-enterprises.ts:1407-1548`), which pays `diversifiedDisposalProceedsCents` (`:1419-1422`, `:1468-1471`) and discharges the decommission payable with no call to `lienSaleGuard`. By contrast `sell_structure` checks it (`src/farmbench/tools/registry/structures.ts:230`) and refuses pledged assets with `SALE_REQUIRES_LIEN_RELEASE`.
- **Pledge path:** `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral` (`:781-893`) accepts any id that `src/farmbench/engine/lender.ts#resolveCollateralValueCents` (`:706-741`) resolves, which explicitly includes structures (`:716-718`).
- **Impact:** a digester/energy structure pledged as loan collateral can be disposed of for cash without a release, unlike every other collateral sale - a settlement trust-boundary break (V6).
- **Fix:** in `retireDiversifiedEnterprise`, check `lienSaleGuard(state.programsState?.applications ?? [], structureId)` for each removed structure before posting proceeds; return `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'pay_off_lien'` or `'release_lien'` as `structures.ts` does.

### BR-03 (High) - The bounded sales observation slice is pruned to `undefined` at opening scale

- **Evidence (code):** `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_CHAR_BUDGET = 900` (`:48`) and `#boundSalesSlices` (`:82-92`) delete slices from `SALES_SLICE_PRUNE_ORDER` until the JSON fits; `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (`:1248`) is called by `buildObservationTail` (`:5338`).
- **Evidence (probe, seed 1):** raw slices are 6,675 chars (`saleableLots` 2,976; `buyerStanding` 1,279; `elevator` 1,214; `assetSales` 857; `buyerTerms` 275). With the default budget every key is deleted and `observation.sales` is absent (`hasSales: false`), so saleable lots, buyer terms, buyer standing and the energy-export slice never reach the agent's observation.
- **Docs:** `lat.md/tools.md#Observations` and the prompt's own check that sale opportunities, grade outcomes and buyer terms surface with enabling tools before a sale.
- **Impact:** a whole observation family is dead at the canonical opening; agents must discover sales information through individual tools instead.
- **Fix:** raise `SALES_SLICE_CHAR_BUDGET` or shrink each slice's payload (drop verbose quality fields, page with `SALES_SLICE_LIMIT`), and add a regression probe asserting `observation.sales !== undefined` on the canonical opening. At minimum never prune the last slice.

---

## Medium

### BR-04 (Medium) - `build_digester` advertises `navDeltaCents: 0` while the immediate NAV delta is -1,000,000c

- **Evidence (code):** `src/farmbench/engine/diversified-enterprises.ts#digesterNavDeltaCents` (`:1089-1096`) = `annualRevenue + resale - capital - decommission` = `1,000,000 + 1,200,000 - 2,000,000 - 200,000 = 0`, returned by `buildDigester` (`:1245`) and in the `SCALE_NOT_MET` refusal (`:1135`).
- **Evidence (probe, seed 1):** NAV before build 22,511,000 -> after build 21,511,000 = **-1,000,000**, while the payload said `navDeltaCents: 0`.
- **Impact:** an agent planning by the advertised delta believes the build is NAV-neutral on day one; it is not - the delta counts revenue that has not been settled (and which is only earned later).
- **Fix:** report the immediate delta (`resale - capital - decommission`) as `immediateNavDeltaCents` and the full-season figure separately (or after settlement), and make the `SCALE_NOT_MET` hint say the same.

### BR-05 (Medium) - `settle_biogas_revenue` reports gross flat cash and coproduct while net cash is lower

- **Evidence (code):** the handler overwrites `revenueCents` with `DIGESTER_ANNUAL_REVENUE_CENTS` and adds `flatCashCents`/`digestateCoproductCents` (`src/farmbench/tools/registry/diversification.ts:361-376`), while `settleBiogasRevenue` also debits cash for the digestate production cost basis (`diversified-enterprises.ts:1318-1334`) and handling (`:1335-1346`), and the engine's own `revenueCents` is `annual - digestateCost` (`:1350`).
- **Evidence (probe, seed 1):** cash +997,000; tool says 1,000,000; engine says 999,000; `digestateCoproductCents` +2,000 although 3,000 cash was paid for it.
- **Impact:** the agent cannot reconcile its cash from the result; the coproduct is presented as a gain when it is a net cost until applied.
- **Fix:** publish `cashDeltaCents` computed from the postings, `netIncomeCents`, and label `flatContractCents` separately; report the coproduct net of its cost basis (or only when applied to soil).

### BR-06 (Medium) - `digesterNavDeltaCents()` is exactly 0, making the `energyExport` observation branch dead

- **Evidence (code):** `src/farmbench/engine/observe-views.ts:1791` gates the slice on `exportQuote.exportableKwh > 0 || digesterNavDeltaCents() > 0`. The probe confirms `digesterNavDeltaCents()` returns `0`, so the second disjunct can never be true. Additionally `digesterAnnualRevenueCents` falls back to `DIGESTER_ANNUAL_REVENUE_CENTS` when no digester exists (`:1796-1798`), so with an export meter but no digester the slice would report a fictitious digester revenue.
- **Impact:** a digester-only farm gets no energy-export slice; an agent with an export meter but no digester sees a phantom revenue term.
- **Fix:** gate on `(state.extendedSystems?.diversified?.digesters.length ?? 0) > 0`, report the digester's own `annualRevenueCents` and an `enablingTool` of `settle_biogas_revenue`, and do not fall back to a catalogue constant when nothing is installed.

### BR-07 (Medium) - Persona lens 55 is a traceability-credit proxy; no counterfactual exercises biogas

- **Evidence (code):** `src/farmbench/runner/lifecycle-drivers-environmental.ts:1480-1487` defines `'55-biogas-revenue-farmer'` through `verificationLens(..., 'verification.traceabilityCreditCents', 60_000, 0, ['digesting','undigested'])`; `#verificationLens` (`:649-666`) only patches `verification.traceabilityCreditCents`.
- **Evidence (artifact):** `docs/reference/scripted-year-baseline.json:1393-1409` records delta 60,000 with careful/control hashes identical to lens `56-ecosystem-credit-sale-farmer` (`:1402-1410`).
- **Impact:** a report can claim the biogas persona is covered while nothing about the digester was ever run; the persona's "pass" is a duplicate of the ecosystem-credit lens.
- **Fix:** replace the transform with a digester setup (qualifying herd + power, `build_digester`, `settle_biogas_revenue`, optionally `apply_digestate`) and a NAV or cash metric; regenerate the committed artifact.

### BR-08 (Medium) - `apply_digestate` bypasses the manure application gates and applies N only with an untagged factor

- **Evidence (code):** `src/farmbench/engine/diversified-enterprises.ts#applyDigestate` (`:1551-1659`) never calls `manureSetbackCheck`, `manureWinterSpreadAssessment`, `manureIncorporationTiming` or `manureVarianceActive`, while `src/farmbench/tools/registry/manure.ts#manureToolEntries` (`apply_manure`, order 19) does. `nitrogenKgHa = Math.max(1, Math.round(appliedKg * 0.075))` (`:1628`) is a literal with a floor; only N is applied (`:1632`).
- **Evidence (probe, seed 1):** 40 kg on F-001 -> soil N 95 -> 98, nitrate 55 -> 58, ammonium unchanged; the write is real.
- **Docs:** `lat.md/environmental-systems.md#Manure application` makes those helpers the application authority; `lat.md/crops.md#Nutrients and fertilizer` makes `applyNutrients` the soil mutation authority.
- **Impact:** a digestate application can legally (in-game) ignore the winter ban and setbacks that the manure path enforces; the N factor has no provenance.
- **Fix:** route through the same setback/winter/incorporation checks (or publish an explicit exemption), add P/K and organic matter from a digestate profile, and replace `0.075` with a published, sourced constant without the `max(1, ...)` floor.

### BR-09 (Medium) - Biogas tool schemas advertise arguments the handlers never read or echo

- **Evidence (code):** `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` merges per-tool and common keys; `src/farmbench/runner/tool-validation.ts#validateToolArgs` (`:252-327`) accepts them in default mode because `#handlerArgSurfaceFor` (`:680-698`) uses the same fallback key set.
- **Evidence (probe, schema-only):** `settle_biogas_revenue` provider keys include `benchmarkRevenueCentsPerAcre`, `dueYearIndex`, `yearIndex`, `contract_id`; `build_digester` includes `herd_id`, `structure_id`; `apply_digestate` includes `soilNSupplyLbAc`, `nitrogenForm`, `nitrogenTiming`. All validate `ok: true` with no `unsupportedArgs`, and the handlers (`diversification.ts:331-344`, `:356-378`, `:390-418`) read none of them and echo none.
- **Impact:** an agent can believe it set a benchmark price, selected a herd or supplied N; the values vanish. It violates the intent of `lat.md/tool-domains.md#Schema fallbacks#Ignored argument policy` ("no argument may be silently ignored"); only `FARMBENCH_STRICT_SCHEMAS=1` rejects them.
- **Fix:** trim the generated key set for these tools, or echo every supplied-but-unread key in `ignoredArgs`; add the misleading keys to `AUDITED_TOOL_ARG_KEYS` with disposition `echoed`/`unsupported`.

---

## Low

### BR-10 (Low) - Digester condition is displayed but never priced by settlement

- **Evidence (code):** `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` (`:21-31`) lowers every structure's condition by 0.5 per 30 days; `get_enterprise_status` publishes `condition` (`diversification.ts:530`); `settleBiogasRevenue` never reads it. A storm-damaged or failed digester still pays the full 1,000,000.
- **Fix:** multiply revenue by a condition factor (or refuse settlement below a threshold) and expose the factor in the result.

### BR-11 (Low) - `get_enterprise_status` misnames the next blocker, omits power, and advertises an unenforced due day

- **Evidence (code):** `src/farmbench/tools/registry/diversification.ts#digesterStatus` (`:505-543`) sets `enablingTool: digester === undefined ? 'buy_livestock' : 'settle_biogas_revenue'` (`:538-541`) regardless of `head >= DIGESTER_MIN_HEAD` or power; it has no `powerAvailable` field; `settlementDueDay: 365` (`:531`) is not checked anywhere.
- **Evidence (probe, seed 1):** with 100 head the build succeeded, and settlement succeeded on day 1 - the due day is decorative.
- **Fix:** report the actual next blocker (scale / power / cash / settle), add `powerAvailable`, and either enforce day 365 or drop the field.

### BR-12 (Low) - Retiring a digester strands digestate lots

- **Evidence (probe, seed 1):** after `retire_enterprise {target:'digester'}`, the lot `DIGESTATE-DIGESTER-0-1-0` (1 kg, 2c) remained in inventory; `apply_digestate` returned `PRECONDITION_FAILED` with `enablingTool: 'build_digester'`, and `byproductSaleGate` refuses sale.
- **Fix:** let `applyDigestate` consume existing digestate lots without a live digester, or settle/clear remaining lots at retirement with a reason.

### BR-13 (Low) - `sell_bulk_lot` does not consult `byproductSaleGate`

- **Evidence (code):** `src/farmbench/tools/registry/manure.ts#sellBulkLot` (`:47-174`) never calls `byproductSaleGate`; it refuses digestate only because the product is absent from the catalogue (`UNKNOWN_PRODUCT`, `:105-114`). The declared gate (`diversified-enterprises.ts:303-326`) returns `NOT_SELLABLE` with `enablingTool: 'apply_digestate'`, and it is used at the other outlets (`market-system.ts:1550`, `market-channels.ts:476`, `markets-specialty.ts:908`).
- **Fix:** call `byproductSaleGate(lot.productId)` in `sellBulkLot` and return its code/data.

### BR-14 (Low) - The digester profit lever ignores the head gate and an existing digester

- **Evidence (code):** `src/farmbench/engine/profit-opportunities.ts` `case 'digester'` availability is `state.livestock.length > 0 || state.fields.length > 0` (`:584-586`), so it advertises `build_digester` at 60 head (probe: `SCALE_NOT_MET`) and after a digester exists (`ALREADY_BUILT`).
- **Fix:** require total head >= `DIGESTER_MIN_HEAD` and no installed digester (and optionally `powerAvailable`).

### BR-15 (Low) - One-season economics cannot profit: 2,000,000c capital vs 1,000,000c annual and 1,200,000c resale

- **Evidence (code):** `DIGESTER_CAPITAL_CENTS` 2,000,000, `DIGESTER_ANNUAL_REVENUE_CENTS` 1,000,000 (`diversified-enterprises.ts:286-287`), resale 60% (`:266`).
- **Evidence (probe, seed 1):** build + settle + retire leaves NAV ~-1,000c (the digestate cost); build alone is -1,000,000c and the season has one settlement.
- **Impact:** the persona's goal ("turn a profit") cannot be met from the digester within a 365-day season; it is a store of value with a two-year payback.
- **Fix:** recalibrate capital/annual revenue for a one-season horizon, or make the annual settlement per remaining season fraction, or document the digester as a multi-year asset and score it on NAV.

---

## Passing checks (no finding)

- **Build herd gate:** seed-1 probe at 60 head -> `SCALE_NOT_MET` with `requiredHead: 100`, `currentHead: 60`, `enablingTool: 'buy_livestock'` (`diversified-enterprises.ts:1128-1139`).
- **Build power gate:** seed-1 probe after `report_grid_outage` -> `PRECONDITION_FAILED`, `power_unavailable`, `buy_automation`/`refuel_generator` (`:1140-1150`; `power-system.ts#powerAvailable` `:233-242`).
- **Cash gate and one-digester rule:** `:1152-1166`.
- **Real double-entry settlement, once per year:** seed-1 probe posted +997,000 cash and a repeat returned `ALREADY_SETTLED` (`:1272-1300`).
- **Real digestate soil write:** seed-1 probe N 95 -> 98, nitrate 55 -> 58 via `applyNutrients`/`applyNutrientFlux` (`soil.ts:690-808`).
- **Digestate sale refused at the primary outlets:** `byproductSaleGate` is called by `market-system.ts:1550`, `market-channels.ts:476` and `markets-specialty.ts:908`.
- **Resale share realised:** seed-1 probe retirement paid 1,200,000c proceeds and discharged 200,000c of decommission payable (`diversified-enterprises.ts:1407-1548`).
- **Digester structure cannot be sold through `sell_structure`:** `structures.ts:144-150` (the earlier NEW-01 is fixed).
- **Power-export lien gate:** `tools/registry/diversification.ts#powerExportLienBlock` (`:82-95`) blocks both export tools.
- **Caller price cannot set the biogas amount:** seed-1 probe with `priceCents: 777` used the engine constants and echoed `ignoredArgs: ["priceCents"]`.
