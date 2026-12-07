# Stage 7 - Profit

Reconcile preventive costs against avoided disease, and compare a complete-programme season with a
deliberate-gap season. Economic viability is **not verifiable** from source alone.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | Costs post through the shared ledger; NAV through scoring. |
| Reachable | Pass | All routes reachable with cash. |
| Executed | Pass | Charges at `herd-health-programme.ts:364`, `herd-work.ts:283`, `animal-care.ts:562`, `call-vet.ts:60`. |
| Effective | Pass | Coverage multiplies disease introduction risk (`livestock-disease.ts:284-285`). |
| Observable | Pass | `get_finance` / `get_nav_breakdown` read posted truth. |
| Settled | Pass | `postLedgerEntry` balances debits and credits on every path. |
| Repeatable | Not established | A second season relies on seeded disease draws not re-probed here. |

## Trace

- Cost sources: diagnostic 800-2500 cents (`herd-health-programme.ts:24-56`); herd-work session
  1500-3000 plus overtime (`herd-work.ts:38-55`); care vaccination 5000 (`care.ts:88-94`); vet visit
  8000 x reputation multiplier (`call-vet.ts:20`, `:44-52`).
- Benefit paths: lower annual infection risk from programme coverage (max 0.5 reduction) and from
  vaccination coverage (`livestock-disease.ts:288-295`); avoided 14-day quarantine sale blocks
  (`:341-349`) and withdrawal blocks (`livestock-health.ts:200-244`).
- Ledger: `postLedgerEntry` (`src/farmbench/engine/ledger.ts`), cash recomputed per action.
- NAV: `computeNav` (`src/farmbench/engine/scoring.ts`) includes herd assets; not recomputed here.
- Source symbols: `healthCoverageRiskFactor` `src/farmbench/engine/livestock-health.ts:247`.
- Evidence class: source-verified for cost arithmetic; **historical/committed-artifact** for any
  profitability claim.

## Result

- **Technical support:** yes, costs and risk multipliers are real and connected.
- **Economic viability:** not verifiable. Seed 42 was not run; neither seed-1 nor generic
  reference profitability would establish this persona. The economically decisive question - does
  a full programme out-earn a deliberate gap over 365 days - requires a dispatcher probe that was
  not authorized.
