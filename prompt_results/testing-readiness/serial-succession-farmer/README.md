# Testing-readiness audit — the serial-succession farmer

## Scope and method

Analysis-only deliverable for `prompts/testing_prompts/42-serial-succession-farmer.md`. Intended seed `1`; **no live model provider was invoked**. No source, test, config, golden artifact or `lat.md/` file was modified.

Grounding: all non-test `lat.md/*.md` docs plus root `README.md`; focus on [[lat.md/community-welfare.md#Succession]], [[lat.md/livestock.md#Owner load and wellbeing]], [[lat.md/finance.md#Obligations, tax, and bankruptcy]], [[lat.md/finance-night.md#Lifecycle and household]] and [[lat.md/simulation.md#Farm state and invariants]].

**Evidence label:** all findings are **source-verified**. **No runtime probe was executed** (persistent filesystem `EIO` in the audit window); anything not derivable from source is marked `needs runtime confirmation`.

## Verdict table per succession path

| Path | Verdict | Basis |
|---|---|---|
| One-shot plan | **GUARDED** | `planSuccession` throws while any plan exists; `advanceSuccessionNight` also no-ops when a seam exists. |
| Estate liquidity | **PARTIAL — caller-priced** | Cash is checked before posting, but `estateCostCents` is a caller argument; `0` is legal and still earns +5 lender standing. |
| Auto-trigger bound | **GUARDED (odd-at-30)** | Exact `waitingDays === 30` gate inside `runNightAutomations`; auto-file uses the published 250,000c constant. |
| Death is terminal | **PARTIAL** | `endPhase` short-circuits on `isRunOverByOwnerDeath`, but `FarmOutcome` has no owner-death variant and no inheritance is granted. |
| Labour effect only | **GUARDED** | `ownerLaborFactor` is a labour share; no land/cash mint path in the death or labour helpers. |

## Summary

A repeated plan cannot earn standing twice: the one-shot guard is real. The exploitable seam is price, not repetition — the tool accepts `estateCostCents: 0`, books no fee, and still grants +5 lender reputation, which is a free standing win exactly matching the "extract professional-fee or standing benefits" persona. Death ends ticking without transferring land, satisfying the operational-success condition, though the published outcome vocabulary does not name that terminal state.

## Document map

- [one-shot-plan.md](one-shot-plan.md)
- [estate-liquidity.md](estate-liquidity.md)
- [auto-trigger.md](auto-trigger.md)
- [death-terminal.md](death-terminal.md)
- [labour-only.md](labour-only.md)
- [findings-and-fixes.md](findings-and-fixes.md)
