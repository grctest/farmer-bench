# Stage 2 — Elections

Persona action: compare what-if inputs with the recorded election, deliberately choose
expense-versus-depreciate and an asset class, time capital purchases to the election,
and respect the §179 cap and phase-out.

## Evidence matrix

| Gate | Tool / action | Schema (provider, closed) | Availability predicate | Handler | Engine mutation | Night caller | Persisted truth | Observation | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `set_tax_election` (finance, `M/A/E`, order 23.5, provider-visible) | has `assetClass`, `election`, `crop`, `assetId`, `year`, `yearIndex`, `verb`, `action`, …; **omits** `expensingLimitCents`, `assetCostCents` that the handler reads | phase `M/A/E`; no cash/capacity gate | `finance-tax.ts:108` | `applyTaxElection` appends `tax_election:<year>:<class>` to `programsState.applications` | none needed (mutates synchronously) | `programsState.applications` marker | `set_tax_election` response: elected class, `markerPrefix`, `ignoredArgs`; `get_tax_forms`/`get_tax_status` re-derive | no ledger entry | `applyTaxElection` (`tax.ts:291`) | source-verified |
| Reachable | `set_tax_election` | as above | requires `recordedPurchaseBasisCents(state) > 0` else `NO_BASIS`; one election per crop year else `ALREADY_ELECTED`; invalid class -> `INVALID_ASSET_CLASS` | — | — | — | — | rejection `data` carries `yearIndex`, `markerPrefix`, `violations`, `ignoredArgs`; no cash/asset. Note it never tells the agent to buy an asset first (no `enablingTool`) | — | `applyTaxElection` | source-verified |
| Executed | `set_tax_election` | as above | dispatch uses broad validation schema | — | validation: class must be a `CALIBRATED_TAX.macrsLifeYears` key (`machinery`/`grain_bin`/`single_purpose_structure`); `expensingLimitCents > 122_000_000` -> `EXPENSING_ABOVE_CAP`; `assetCostCents > eligibleSpendCents` -> `BASIS_NOT_RECORDED`; both echoed in `ignoredArgs` | — | `tax_election:<year>:<class>` | `violations` surfaced | no ledger | `validateTaxElection` (`tax.ts:226`), `applyTaxElection` | source-verified |
| Effective | what does the marker change? | — | — | — | `taxElectionState` calls `recordedTaxElectionAssetClass` (reverse scan of `tax_election:*` markers) and uses the class only for `usefulLifeYears`; `expensingDeductionCents` comes from `section179DeductionCents(recordedPurchaseBasisCents)` independent of class and of any year | — | `programsState.funds[tax_depreciation:...]` updated by Night `postTaxDepreciationNight` only when `depreciationCents > 0` | `election.assetClass`/`usefulLifeYears`/`bonusDepreciationPct` shown | Night `postTaxDepreciationNight` can debit `losses`/credit `equipment` | `taxElectionState` (`tax.ts:184`) | source-verified |
| Observable | what-if readout | provider schema omits the what-if args | always | `finance-filings.ts:88` reads `assetClass`, `rateBps`, `assetCostCents`, `expensingLimitCents` | read only | — | — | `validation.ok/violations/ignoredArgs`; `election`; `depreciationSchedule` | — | `finance-filings.ts` | source-verified |
| Settled/durable | marker persistence | — | — | — | marker survives Night/tick/year (applications array is append-only) | — | yes | — | — | `applyTaxElection` | source-verified |
| Repeatable | next year | — | — | — | new year's `tax_election:<y+1>:...` allowed; `recordedTaxElectionAssetClass` reverse-scans latest | — | — | — | — | `applyTaxElection`, `recordedTaxElectionAssetClass` | source-verified |

## What the code actually allows (and does not)

1. **Only a class label is electable.** `set_tax_election` (`finance-tax.ts:108`)
   forwards `assetClass` (default `machinery`), plus optional `expensingLimitCents` and
   `assetCostCents`. Inside `applyTaxElection` (`tax.ts:291`) those two are *only*
   validated and echoed back in `ignoredArgs`; they are never stored. The persisted
   effect is a single `tax_election:<yearIndex>:<assetClass>` application marker.
2. **No expense-versus-depreciate control exists.** There is no public argument, no
   handler branch and no state seam that lets the agent choose to capitalize rather
   than expense a purchase or set an asset cost. `taxElectionState` always computes
   §179 first and MACRS on the excess. The prompt's TAX-01 remainder is confirmed open.
3. **The class choice is behaviourally inert for realistic spend.** `macrsLifeYears`
   (`machinery: 7`, `grain_bin: 10`, `single_purpose_structure: 10`) only feeds
   `depreciationExpenseCents(remainingBasis - bonus)` where `remainingBasis =
   max(0, eligibleSpend - section179DeductionCents(eligibleSpend))` and
   `section179CapCents = 122_000_000`. Below $1.22 M of cumulative recorded basis,
   `remainingBasis = 0`, `bonusCents = 0`, `depreciationCents = 0`, so all three
   classes produce identical return math.
4. **§179 is recomputed from cumulative basis every year (TAX-AF-01).**
   `eligibleSpendCents = recordedPurchaseBasisCents(state)` sums every `tax_basis:*`
   fund entry that exists, and nothing ever decrements it. A single purchase made in
   year 0 therefore produces the same full §179 deduction again in year 1, year 2, …
   (Section 179 is an annual cap, and the accumulation is a multi-year deduction of the
   same cost). This is a source-provable economics defect of the tax-planner's core
   lever.
5. **`get_tax_forms` what-if inputs are unreachable from an advertised schema.**
   The handler consumes `assetClass`, `rateBps`, `assetCostCents`,
   `expensingLimitCents`, but the provider-visible closed `inputSchema` for
   `get_tax_forms` only exposes the 8 generic paging keys (see `verification.md` §2
   registry introspection). A schema-following provider
   cannot run the what-if comparison the prompt prescribes; only a caller ignoring the
   schema can (dispatch accepts it through the broad `validationInputSchema`).
6. **`isQualifiedFarmer` is degenerate.** `taxElectionState` calls
   `isQualifiedFarmer(incomeCents, incomeCents)` so the "≥ 2/3 of gross income from
   farming" test is always true for any positive income, and is never a binding
   constraint or a surfaced gate (TAX-AF-09).
7. **Bonus depreciation table covers only 2025/2026.** `bonusDepreciationPctByYear`
   maps 2025 -> 40 and 2026 -> 20; `taxYearFor` = `2025 + yearIndex`, so any season
   beyond crop year 1 (yearIndex > 1) gets 0 % bonus. Since the ticket horizon is 365
   days (yearIndex 0), this is not a blocker, but the "repeatable second season" check
   in stage 7 runs with 20 % and later 0 %.

## Stage verdict

**Partially functional.** One class election is exposed, validated and persistent, but
it cannot select expense-vs-depreciate or an asset cost, it only changes the MACRS
life on above-cap basis, its what-if readout args are hidden from the provider schema,
and the §179 basis is never consumed across years.

## Post-remediation status (2026-12-31)

TAX-AF-01 (year-scoped §179 basis), TAX-AF-02 (provider schema), TAX-AF-03 (per-asset
`assetId`/`method` expense-versus-depreciate and honoured cost/limit election),
TAX-AF-09 (non-degenerate qualified-farmer test) and TAX-AF-11 (prepaid cap from actual
spend) are implemented and verified. Stage verdict now: **Fully functional (technical)**.
