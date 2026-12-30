# Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for `crop insurance policy` through all cash flows, fees and the final settlement, repeat a second year to prove the position and standing persist, and report technical support and economics separately.

## Stage verdict

**Partially functional (source-verified; runtime not probed).**

The state model, ledger postings and invariants support a one-year and two-year cycle, and the source-derived cash-flow reconciliation closes. The economic result is **not evidenced** because no fixed-seed dispatcher run was executed (CI-03). The appeal and observation defects (CI-05, CI-06, CI-10) reduce repeat-cycle recoverability and clarity.

## Fixed audit context

| Item | Value |
|---|---|
| Intended seed | `ci-audit-2026` |
| Ruleset | `standard` |
| Opening scenario | default `buildStartingState` |
| Horizon | 365 days (year 0), then repeat year 1 |
| Probe status | **Not runtime-probed** (no operator authorization) |

## Source-derived cash-flow reconciliation (illustrative corn, 80%, 100 acres)

All values are integer cents computed from persisted state formulas; this is **source-derived arithmetic**, not a runtime observation.

| Event | Formula / source | Year 0 | Year 1 (renewal) |
|---|---|---|---|
| Enroll (`enroll_insurance`) | `premiumCents = 1285 × acres` = 128,500 for 100 ac; no ledger posting | 0 cash | 0 cash |
| Premium bill (day 168, run) | `insuranceBillingNight`: debit `insurance`, credit `cash` for `policy.premiumCents` | −128,500 | −128,500 |
| Prevented planting (optional) | `round(acres × round(aph × cov × projPrice) × factor)`; corn factor 0.55; e.g. 100 ac → 4,167,240 (paid at scheduled day) | +I_pp if claimed | +I_pp if claimed |
| Crop indemnity (day 365) | `indemnityCentsFromPolicy`: `round(max(0, 205×0.8 − actualYield) × harvestPrice(475) × insuredAcres)` | +I if claim ready, else 0 | +I if claim ready, else 0 |
| Fraud fine | `round(0.25 × premiumCents)` = 32,125; cash portion, remainder to `accounts_payable`; no indemnity | −32,125 split | −32,125 split |
| End-of-year cash contribution | premium + indemnity + any prevented-planting payment − fines | −128,500 + I | −128,500 + I |

- Maximum crop indemnity at zero yield: `round(205 × 0.8 × 475 × 100) = 7,790,000` cents ($77,900), so the instrument can pay out only when the measured yield falls below the guarantee (`APH × coverageLevel`), exactly as documented.
- The premium is charged once per coverage year: `insuranceBillingNight` stamps `premiumBilledYearIndex`; a second Night does not re-bill, and a prior-year stamp does not suppress the next year's bill.
- The indemnity is settled once: `insuranceSettlementNight` sets `settledYear`, and `settledCropYears` prevents a second same-crop policy from re-paying; a replay sees `settledYear === clock.yearIndex`.
- The policy has no accrued premium balance or embedded margin; it is a fixed-premium, settlement-at-year-end contract.

## Technical support vs economics

- **Technical support (`source-verified`):** the end-to-end path exists — enrollment, document gate, claim notice, settlement, prevented-planting schedule and settlement, observation, ledger and invariants. Remaining technical defects are CI-05, CI-06, CI-07, CI-08, CI-09, CI-10, CI-11, CI-12, CI-13, CI-14, CI-15, CI-16.
- **Economics (`not evidenced`):** no fixed-seed 365-day run was executed; this report does not assert a positive/negative net return, expected loss ratio or seed-level profitability. The illustrative arithmetic above only proves the directions and bounds of the published math.

## Evidence matrix

| Check | Source symbol | Observed fact | Evidence class |
|---|---|---|---|
| Ledger balance | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#assertLedgerBalanced` | Every insurance posting is balanced (`insurance`/`cash`; `cash`/`other_income`; `fines`/`cash`/`accounts_payable`) | source-verified |
| State invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` → `invariants-insurance.ts#assertInsuranceState` | Unique ids, bounded money, valid claim years/days, positive settlement only with noticed/documented claim | source-verified |
| Tick integration | `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/finance-system.ts#createFinanceSystem` | Finance system runs on Night ticks; invariants run after each tick; cash/ledger parity enforced | source-verified |
| NAV scoring | `src/farmbench/engine/scoring.ts#computeNav` | NAV reads ledger balances; insurance premium is expensed and indemnity is `other_income`, so no hidden insurance asset/liability is omitted | source-verified |
| Year 1 repeat | `enroll_insurance` (`renew`), `insuranceBillingNight`, `insuranceSettlementNight` | Renewal stamps a new coverage year; `premiumBilledYearIndex` and `settledYear` are year-keyed, so a second cycle re-bills and can settle again | source-verified |
| Two-year persistence | `assertInsuranceState`, `assertLedgerBalanced` | State survives the year boundary; previous-year policy remains readable; claim/settlement fields remain bounded | source-verified |
| Repeat-cycle gaps | CI-05, CI-10, CI-16 | Prior-year appeal lookup fails; lapsed-policy wall false positive; sales-closing marker not year-scoped | source-verified |

## Repeatability path (source trace)

1. Year 0 day 1–15: `enroll_insurance` writes the policy; `availableToolsForState` always exposes it in M/A/E.
2. Day 137 and later: `file_acreage_report` + proof-of-loss; `report_crop_loss` before the notice window closes.
3. Day 168 Night: `insuranceBillingNight` posts the producer premium once.
4. Day 365 Night: `insuranceSettlementNight` evaluates coverage/claim readiness and posts the indemnity or a denial; `settleDuePreventedPlanting` pays any scheduled PP item.
5. Year 1 day 1–15: `enroll_insurance` `action: 'renew'` (subject to CI-07 schema requirement) writes a new coverage year; the same policy id continues.
6. Day 168 and day 365 repeat; the prior-year `settledYear`/`premiumBilledYearIndex` values do not block the new year's billing/settlement.

## Stage findings

- **CI-03 (open evidence gap):** economic viability is not evidenced; no fixed-seed dispatcher probe was executed.
- **CI-05 (High):** the denial appeal cannot reach a day-365 denial in the repeat year.
- **CI-10 (Medium):** an unrenewed policy still appears on the year-2 payable wall.
- **CI-16 (Low):** prior-year sales-closing compliance marker lets later-year coverage void checks pass.

