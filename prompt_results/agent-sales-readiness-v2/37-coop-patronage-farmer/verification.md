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
