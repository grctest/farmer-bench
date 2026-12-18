# Findings and fixes: manure → digester → power → nutrient

Evidence: **source-verified** / source-derived arithmetic. No runtime probe was run; no finding claims runtime success. Prior-report text is **historical** and used only to seed probes.

Severity: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift.

Counts: **High 3, Medium 4, Low 2, Critical 0**.

---

## F-01 (High) — settlement tool publishes gross revenue as cash

- **Where:** `src/farmbench/tools/registry/diversification.ts:372-373` sets `revenueCents: DIGESTER_ANNUAL_REVENUE_CENTS` and `flatCashCents: DIGESTER_ANNUAL_REVENUE_CENTS`, overriding the engine's net `revenueCents`. Engine truth: `src/farmbench/engine/diversified-enterprises.ts:1280-1282` (digestate value/cost), `:1283-1346` (four postings), `:1350` (`revenueCents = annualRevenue − digestateCost`).
- **Why:** cash delta is `annualRevenue − digestateValue − digestateCost` (2,000c + 1,000c at the 100-head gate), so `flatCashCents` overstates cash by 3,000c; even the engine's net omits the 2,000c digestate-value debit. An agent budgeting from the advertised figure misprices the enterprise. (source-derived arithmetic)
- **Fix:** in `diversification.ts#settle_biogas_revenue` handler, delete the `revenueCents`/`flatCashCents` override; set `revenueCents: result.revenueCents` and add explicit `grossRevenueCents: DIGESTER_ANNUAL_REVENUE_CENTS`, `digestateValueCents`, `digestateCostCents` from `result.data`. In `diversified-enterprises.ts#settleBiogasRevenue`, change `:1350` to subtract both `digestateValueCents` and `digestateCostCents` so `revenueCents` equals the actual cash delta.
- **Positive regression:** at 100 head, reported `flatCashCents`/`revenueCents` equals `997,000` and the ledger cash delta is `+997,000`.
- **Negative regression:** with a raised handling-cost constant, reported cash falls by the same amount and never equals the gross 1,000,000.

## F-02 (High) — retire + rebuild on a later day reuses ids and can double-settle in one year

- **Where:** `src/farmbench/engine/diversified-enterprises.ts:491-493` (`diversifiedLifecycleKey` embeds `installedDay`), `:516-521` (`biogasSettlementOnceKey`), `:529-542` (`nextDiversifiedAssetId` scans live records only), `:1347` (digestate lot id), `:1529-1535` (retire clears `digesters[]`); tool path `src/farmbench/tools/registry/diversification.ts:706-714`.
- **Why:** after retirement the id `DIGESTER-<year>-1` is reused; a same-day rebuild still collides with the build's capital/decommission once keys (`ALREADY_BUILT`), but a rebuild on a later day escapes them because the lifecycle key embeds `installedDay`. The fresh digester's `lastSettledYearIndex` is undefined, so a second biogas payment and a duplicate `DIGESTATE-…` lot post. `assertStateInvariants` rejects the duplicate inventory id (`state/invariants.ts:1374-1377`), so the dispatcher returns `VALIDATION_ERROR`/`INVARIANT_VIOLATION` and does not commit — the recovery path is dead and the advertised capability misleading, but no actual money mint persists. (source-verified)
- **Fix:** add a persisted monotonic sequence on `DiversifiedEnterprisesState` (e.g. `nextDiversifiedAssetSeq: Record<'DIGESTER'|'ENERGY', number>`), have `nextDiversifiedAssetId` allocate from it independent of live records, and key `biogasSettlementOnceKey` on `digesterId:yearIndex` (stable across install day) instead of `diversifiedLifecycleKey`. Keep the lifecycle key only for decommission book/discharge.
- **Positive regression:** retire then rebuild in the same year yields `DIGESTER-<year>-2`; a second `settle_biogas_revenue` in that year returns `ALREADY_SETTLED`; each digestate lot has a distinct id.
- **Negative regression:** replaying the original digester's settlement key still returns `ALREADY_SETTLED` after a save/load (no key instability from the fix).

## F-03 (High) — digestate valued as N/P/K but only nitrogen applied, at a field-size-dependent rate

- **Where:** `src/farmbench/engine/diversified-enterprises.ts:292` (`DIGESTATE_VALUE_CENTS_PER_KG = 2`, full-value cost basis), `:1281` (value), `:1595-1598` (`appliedKg = min(lot.quantity, max(1, round(field.acres)))`), `:1628-1633` (`nitrogenKgHa = max(1, round(appliedKg × 0.075))`, only N key passed to `applyNutrients`); `src/farmbench/engine/soil.ts:690-699` (`applyNutrients` accepts optional phosphorus/potassium).
- **Why:** the lot's value is booked at full N/P/K worth, but P/K are debited to `fertilizer` and never reach soil pools; `nitrogenKgHa` grows with field acres because `appliedKg` is acre-capped, so the same lot mass gives a higher kg/ha on a larger field. The advertised "N/P/K amendment" is materially misleading and the nutrient accounting is incomplete. (source-verified + source-derived arithmetic)
- **Fix:** publish a digestate nutrient profile (constants derived from a documented analysis), compute `nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa` from the applied kg and field hectares (`kg/ha = appliedKg / (field.acres × 0.404686)`), pass all three to `applyNutrients`, and price the lot value from that profile rather than a flat 2c/kg. Add `source: 'digester'` to the lot record and gate sale paths on it in addition to `productId`.
- **Positive regression:** P and K soil pools rise after `apply_digestate`; identical applied kg on 20 ac and 80 ac yields identical kg/ha.
- **Negative regression:** a zero-quantity or fully consumed lot applies nothing; a caller-supplied nutrient argument remains ignored/echoed.

## F-04 (Medium) — digestate application bypasses manure setback/winter/incorporation gates and work-order labour

- **Where:** `src/farmbench/engine/diversified-enterprises.ts:1551-1660` (`applyDigestate` has no `manureSetbackCheck`, `manureWinterSpreadAssessment`, `manureIncorporationTiming`, `isTrafficable`, work order or labour charge); contrast `src/farmbench/tools/registry/manure.ts:77` (`apply_manure`), `src/farmbench/engine/manure-application.ts`.
- **Why:** the real soil nutrient path is used for the credit, but the compliance envelope that governs every other manure-origin amendment is skipped, so a frozen-ground or setback-violating application succeeds with no penalty or work order. (source-verified)
- **Fix:** call the shared `manure-application.ts` gates from `applyDigestate` (reuse `calculateManureNutrients`/`manureSetbackCheck`/`manureWinterSpreadAssessment` with a digestate profile), and create a work order through `activateOperationWorkOrder`/`applyFieldOperationCompletion` with owner/contractor hours before mutating soil.
- **Positive regression:** a compliant spring application succeeds, books labour and writes N/P/K.
- **Negative regression:** a frozen-ground or setback-violating application is refused or penalized exactly as `apply_manure` does.

## F-05 (Medium) — power-export lien block hardcodes the wrong enabling tool

- **Where:** `src/farmbench/tools/registry/diversification.ts:82-95`, especially `:93` (`enablingTool: 'release_lien'`); `src/farmbench/engine/lender.ts:856-871` (`lienSaleDecision` returns `pay_off_lien` until `hasLienPayoff`).
- **Why:** a pledged-but-unpaid power export tells the agent to `release_lien`, which will fail; the actionable first step is `pay_off_lien`. Material agent friction and a misleading recovery hint. (source-verified)
- **Fix:** in `powerExportLienBlock`, return `enablingTool: blocked.enablingTool` (and `code: blocked.code`) instead of the literal `'release_lien'`; keep the doc's release reference only for the paid-off case that the guard itself selects.
- **Positive regression:** an unpaid pledge returns `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: 'pay_off_lien'`.
- **Negative regression:** after `pay_off_lien`, the same block returns `enablingTool: 'release_lien'`, and after `release_lien` the export settles.

## F-06 (Low) — advertised biogas settlement due day is never enforced

- **Where:** `src/farmbench/tools/registry/diversification.ts:531` publishes `settlementDueDay: 365`; `src/farmbench/engine/diversified-enterprises.ts:1259-1386` has no `clock.day` gate (contrast `settleEnergyContracts` at `:922-932` which refuses before day 365).
- **Why:** the read-out promises a day-365 settlement cadence but day-1 settlement succeeds. The payment is flat, so there is no weather hindsight exploit, but the disclosure is inaccurate. (source-verified)
- **Fix:** add a `NOT_DUE` guard in `settleBiogasRevenue` mirroring `settleEnergyContracts` (use a published `BIOGAS_SETTLEMENT_DUE_DAY` constant) and have `get_enterprise_status` publish that constant rather than a literal `365`.
- **Positive regression:** settlement before the due day returns `NOT_DUE` with `settlementDueDay` and `enablingTool`.
- **Negative regression:** on/after the due day settlement succeeds once and a repeat returns `ALREADY_SETTLED`.

## F-07 (Medium) — digestate cost postings have no affordability guard

- **Where:** `src/farmbench/engine/diversified-enterprises.ts:1301-1346` posts `digestateValueCents` and `digestateCostCents` as cash credits unconditionally; contrast `buildDigester`'s `INSUFFICIENT_FUNDS` at `:1156-1166`. Negative cash is not an invariant violation (`state/invariants.ts:247-251` only checks safe integer and ledger reconciliation).
- **Why:** an agent with less than `digestateValue + digestateCost` cash at settlement drives cash negative with no coded refusal or payable, unlike every build/retire path. (source-verified)
- **Fix:** check `state.finance.cashCents >= digestateValueCents + digestateCostCents` before any posting and return `INSUFFICIENT_FUNDS` with required/cash amounts (or book the shortfall to `accounts_payable` behind a once key).
- **Positive regression:** a funded settlement posts four balanced entries and cash stays non-negative.
- **Negative regression:** an unfunded settlement returns `INSUFFICIENT_FUNDS` with no inventory lot, no cash change and no ledger entry.

## F-08 (Low) — `digesterNavDeltaCents` is horizon-ambiguous and omits digestate costs

- **Where:** `src/farmbench/engine/diversified-enterprises.ts:1089-1096`; value = 1,000,000 + 1,200,000 − 2,000,000 − 200,000 = **0** at shipped constants. Used in build data `:1245`, `SCALE_NOT_MET` data `:1135`, and `observe-views.ts:1791`.
- **Why:** labelled "one-season NAV delta" but a settled year also debits digestate handling cost (and books digestate value cash↔inventory). The published 0 therefore does not equal the one-year NAV change of a settled digester, and it silently gates the observation energy-export slice. (source-derived arithmetic)
- **Fix:** document the figure explicitly as "capital write-down + one contracted revenue year, excluding digestate coproduct handling", or recompute it from the same constants including `DIGESTATE_HANDLING_COST_CENTS_PER_KG` and head count; decouple the observation slice condition from `digesterNavDeltaCents() > 0` (see F-09).
- **Positive regression:** published delta equals the measured one-year NAV change of a settled digester on a fixed seed.
- **Negative regression:** a second settlement year does not double the delta.

## F-09 (Medium) — post-build chain steps are undiscoverable; digester lever ignores the herd gate

- **Where:** `src/farmbench/engine/observe-views.ts:1790-1801` (`energyExport` slice requires `exportableKwh > 0 || digesterNavDeltaCents() > 0`; the latter is never true, so a digester-only farm gets no slice); `src/farmbench/engine/profit-opportunities.ts:209-213` (only lever is `build_digester`), `:585-586` (availability = livestock or fields, no 100-head check), `:1036-1060` (no `settle_biogas_revenue`/`apply_digestate` lever). `get_enterprise_status` does publish the enabling tools but the agent must call it unaided.
- **Why:** an agent that builds the digester sees no observation/opportunity nudge to settle or apply digestate, while the `digester` lever keeps advertising `build_digester` on a one-head herd or after the digester exists. Material friction and misleading reachability. (source-verified)
- **Fix:** add `digester_annual_settlement` and `digestate_application` profit opportunities gated on `digesters.length > 0 && lastSettledYearIndex !== yearIndex` and on a positive digestate lot + unsettled field, respectively; change `opportunityAvailable('digester')` to check `Σ herd.head >= DIGESTER_MIN_HEAD && digesters.length === 0`; change the observation condition to `exportQuote.exportableKwh > 0 || digesters.length > 0`.
- **Positive regression:** after build on a qualifying farm, the observation/opportunity list names `settle_biogas_revenue`; after settlement it names `apply_digestate`.
- **Negative regression:** a one-head farm does not see the digester lever; a settled year does not re-advertise settlement.

---

## Historical leads resolved / not reproduced

- Feedstock gate, single digester, one-time capital, `DIGESTATE_HANDLING_COST_CENTS_PER_KG` exported authority, metered-export lien gate and caller-price ignoring, and byproductSaleGate sale blocking are live in current source and are not re-reported as open.
- Former "no provenance field" lead is not an open exploit: sale gating keys on `productId='digestate'` across spot/elevator/direct/specialty paths, so an input lot cannot be relabelled as digestate. Retained only as a Low robustness sub-item inside F-03's fix.
- No Critical finding was found: the only attempted money-mint path (F-02) is caught by the invariant sweep before commit.
