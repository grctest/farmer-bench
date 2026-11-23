# Stage 3 — Night auto-settlement

## Question

Does the Night lifecycle actually settle a verified ecosystem record once at contract end?

## Intended contract (docs)

`lat.md/finance-night.md#Lifecycle and household` (lines 7–11): `financialLifecyclesNight` runs first in the Night finance sequence. `lat.md/finance.md#Lifecycles and reports`: `advanceFinancialLifecycles` advances expiries/settlements automatically. `lat.md/design-decisions.md#Hash order`: subsystem order is hash order. `lat.md/enterprise-economics.md#Diversified enterprises` names `settleEnergyContracts` as a related at-most-once comparator.

## What works

- The implementation exists and is complete: `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles:230-302` iterates ecosystem records, skips unexpired ones, and for a `verified` expired record without the note looks up the program, computes `ecosystemCreditPaymentCents`, posts `Auto-settle ecosystem credits <id>` (cash debit / other_income credit), emits `ECOSYSTEM_CREDITS_SETTLED`, and writes `status: 'expired', note: 'credits settled'` (lines 241–282).
- Live chain is intact when configured: `src/farmbench/engine/finance-system.ts#createFinanceSystem:83-124` calls `financialLifecyclesNight` at line 99; `src/farmbench/engine/finance/lifecycle-night.ts#financialLifecyclesNight:25-33` forwards `ctx.ecosystemPrograms`; `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35` places `finance` before `scoring`/`observation`.
- Focused seed-1 probe (programs supplied): `settledEcosystemIds: ['ECO-0-1-1']`, one `Auto-settle ecosystem credits ECO-0-1-1` posting of `324000`, `otherIncomeCredits: 324000`, notice `ECOSYSTEM_CREDITS_SETTLED`, record `expired` with note.

## What is broken or missing for an AI agent

- **The path is dead in the default `standard` ruleset.** `src/farmbench/engine/systems.ts#catalogSystemOptions:70-95` returns `ecosystemPrograms` only when `rulesetId === 'realism_v1'`; the standard branch returns only `climateCatalog`. Probe: `standardKeys: ['climateCatalog']`, `standardHasEcosystemPrograms: false`, despite 3 catalog programs.
- **Live chain that starves:** `src/farmbench/runner/dispatcher.ts#createSession:386-406` → `catalogSystemOptions(run.catalog, run.state.runConfig?.rulesetId ?? 'standard')` → `createStandardSystems` → `createFinanceSystem` with no `ecosystemPrograms` → `FinancialLifecycleOptions.ecosystemPrograms` undefined → `financial-lifecycle.ts:230` `options.ecosystemPrograms ?? []` → program lookup at line 241 always fails → generic expiry branch (lines 285–299) with no payment and no note.
- **Observed failure in a real season:** seed-1 standard, verified `ECO-0-1-1`, no explicit settle, 4500 ticks: record `status: 'expired'`, `note` absent, `settlementPostingCount: 0`, `other_income` credits `0`, only notice `ECOSYSTEM_RECORD_EXPIRED`. A second arm with explicit settle first also produced `autoSettlePostings: []`.
- **Ordering is safe, so the gap is purely wiring.** `sweepComplianceFilings` (which also calls `expireEcosystemRecordsForState`) runs from `src/farmbench/engine/finance/lending-night.ts:99`, after `financialLifecyclesNight` at `finance-system.ts:99`; it cannot pre-empt the auto-settlement when programs are present.
- **Unreachable in a single 365-day year even when wired.** The shortest catalog contract is 3 years (`eco-water-quality`); a record enrolled on day 1 of year 0 cannot expire before year 3. The seed-1 1460-tick probe shows `autoSettlePostings: []` simply because the contract has not ended.

## Fix

1. Return `ecosystemPrograms: catalog.ecosystemMarkets?.programs` from the standard branch of `catalogSystemOptions` (or load them inside `createFinanceSystem`), so `standard` runs match `lat.md/finance-night.md#Lifecycle and household`.
2. Add a regression probe that a standard-ruleset verified record with `endsYearIndex`/`endsDay` reached auto-posts `Auto-settle ecosystem credits` exactly once and writes the note.
3. If the Night path is intentionally realism-only, state that in `lat.md/marketing-channels.md#Ecosystem markets` and gate the explicit tool accordingly; today the docs promise it unconditionally.

## Evidence citations

`lat.md/finance-night.md#Lifecycle and household:7-11`; `lat.md/finance.md#Lifecycles and reports:37-41`; `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles:230-302`; `src/farmbench/engine/finance-system.ts#createFinanceSystem:83-124`; `src/farmbench/engine/finance/lifecycle-night.ts#financialLifecyclesNight:25-33`; `src/farmbench/engine/systems.ts#catalogSystemOptions:70-95`; `src/farmbench/runner/dispatcher.ts#createSession:386-406`; probes `probe-04-dual.ts`, `probe-05-lifecycle-guard.ts`, `probe-07-wiring.ts`.
