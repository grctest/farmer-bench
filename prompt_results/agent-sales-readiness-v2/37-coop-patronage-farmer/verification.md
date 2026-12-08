# 37 - Verification

## Fixed evidence setup

- Seed: 42 (audit brief default; the prompt suggests `--seed 1`, but no run was executed)
- Ruleset: current single ruleset
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime status: **not re-probed** - no dispatcher probe, harness, model provider or lat CLI was run

## What was verified

| Area | Verified | Evidence |
|---|---|---|
| Patronage split helper and constant | Yes | `coop.ts:14`, `:73-89` |
| Split live at delivery and Night | Yes | `community.ts:726`, `transfers-night.ts:73` |
| Night caller of `patronageNight` | Yes | `finance-system.ts:181` |
| Night distribution reachability | No - always zero eligible bushels | `community.ts:798-801` + `transfers-night.ts:67-71` |
| NAV haircut in scoring | Yes | `scoring.ts:176-177` |
| Haircut caller-override rejection | Yes | `finance.ts:1817-1821` |
| Capital call scheduling/settlement | Yes | `coop-system.ts:114-140`, `:341-462`, `lending-night.ts:128-130` |
| Capital call tools | Yes | `finance.ts:1938-2134` |
| Failure write-down and NAV effect | Yes | `coop-system.ts:465-552`, `scoring.ts:176-177` |
| Ledger/state equity invariant | Yes | `invariants.ts:245-284` |
| Buyer/neighbour standing on delivery | Yes | `community.ts:768-818` |
| Retained margin deduction | No - helper has no live caller | `coop.ts:106-117` |
| Patronage due observability | No | `finance.ts:1809-1849` |

## What could not be verified

- End-of-season economic outcome (cash, NAV) for a fixed seed: requires executing the harness, which the brief forbids.
- Whether the delivered-equals-patronized invariant was intentional: code and docs conflict, so it is recorded as a defect rather than asserted as a bug beyond evidence.
- Dispatcher-level availability ordering: checked by registry symbol, not by an actual `availableToolsForState` invocation.

## Queries used

- `grep` over `src/farmbench/**/*.ts` for `patronageNight|settleDueCoopCapitalCalls|writeDownCoopFailure|settleOverdueCoopCalls|scheduleEngineCoopCapitalCall|scheduleEngineCoopFailure|coopEquityValueCents|coopEquityFromState|patronageSplitCents`
- `grep` for `join_coop|coop_capital_call|pay_coop_call|leave_coop|coopFailure|coopPatronage`
- `grep` for `deliveredBushels|patronizedBushels|cashPatronageCents|lastPatronageYearIndex|membershipShares|capitalCallCents`
- `grep` for `retainedMarginCents`
- Direct reads: `coop.ts`, `coop-system.ts`, `transfers-night.ts`, `lending-night.ts`, `finance-system.ts`, `finance.ts` (1780-2339), `community.ts` (540-855), `scoring.ts` (150-194), `observe.ts` (3370-3429), `invariants.ts` (240-284)

## Evidence-class summary

- source-verified: all findings and stage claims
- runtime-probed: none
- committed-artifact: none used
- historical: none used

No files outside `prompt_results/agent-sales-readiness-v2/37-coop-patronage-farmer/` were modified.

---

## Enhancement pass

Re-verified every finding against the current tree (source only; no dispatcher probe, harness, provider or lat CLI was run).

- Re-verified: F37-01 (`transfers-night.ts:54-71`, `community.ts:798-801`, `invariants.ts:257-269`), F37-02 (`coop.ts:106-117`, `observe.ts:3418-3421`, `public/engine.ts:765`), F37-03 (`community.ts:749-766`, `transfers-night.ts:35-51,119-138`), F37-04 (`coop-system.ts:353,440-447`), F37-05 (`coop.ts:41`, `coop-system.ts:291,325,364`), F37-06 (`finance.ts:2136-2170`, `coop-system.ts:471-477,513-552`), F37-07 (`finance.ts:1809-1849`, `observe.ts:3402-3423`, `observe-views.ts:1302-1307`, `tools/registry/observe.ts:1540-1563`).
- Also checked: `lending-night.ts:118-133` (Night sweep order), `finance-system.ts:167-184` (patronage/tax order), `scoring.ts:174-182` (NAV pricer), `coop-system.ts:80-299` (call terms, default, failure scheduling).
- Could not be re-verified: end-of-season cash/NAV outcome and the day-365 patronage branch - these need a runtime probe, which is not authorized here ("runtime not re-probed").
- Grep/read queries used: `patronageNight|patronizedBushels|deliveredBushels|lastPatronageYearIndex`, `retainedMarginCents`, `writeDownCoopFailure|settleDueCoopCapitalCalls|settleOverdueCoopCalls`, `coopPatronageCents`, plus direct reads of `transfers-night.ts`, `coop.ts`, `community.ts` (680-859), `coop-system.ts` (80-589), `finance.ts` (1790-2322), `observe.ts` (2070-2109, 3380-3449), `observe-views.ts` (1270-1329), `scoring.ts` (150-189), `invariants.ts` (240-289), `lending-night.ts` (100-149), `finance-system.ts` (160-199), `tools/registry/observe.ts` (1530-1579).
- Evidence classes: all enhancement dispositions are source-verified; runtime-probed: none; committed-artifact: none; historical: none.
- Dispositions: 5 confirmed, 2 corrected, 0 invalidated, 1 new (NEW-01).
