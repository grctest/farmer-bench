# Stage 2 — Capital and setup

**Question:** Do `build_protected_structure` and `manage_greenhouse enable/climate` create NAV-bearing structure records with field eligibility, frost buffer, Night energy billing, humidity drift and condition recovery?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `buildProtectedStructure` exported and tool-backed | `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure` line 209; `cropAnimalExpansionToolEntries` line 204 | source-verified | Pass |
| `enableGreenhouseClimate` / `setGreenhouseClimate` exported and tool-backed | `engine/greenhouse-climate.ts` lines 90,148; `tools/registry/greenhouse.ts:60,95` | source-verified | Pass |
| Night energy/disease/condition drift has live callers | `advanceGreenhouseNight` (`greenhouse-climate.ts:313`) called by `engine/labor-system.ts:698`; `advanceProtectedNight` (`protected-cultivation.ts:289`) called by `runNightAutomations` (`engine/automation.ts:634`), which is called by `runScheduler` (`scheduler/index.ts:1858`) | source-verified | Pass |
| Frost buffer and protected yield factor feed crop settlement | `protected-cultivation.ts#frostBufferC` line 92, `#protectedYieldFactor` line 126; consumed by `engine/agronomy.ts:1274,1349` | source-verified | Pass |
| Duplicate-install rejection and field bounds | `buildProtectedStructure` validation; `assertGreenhouseState` (`engine/state/invariants-extra.ts:1006`, called from `invariants.ts:167`) | source-verified | Pass |
| Climate modes `vent`/`heat`/`closed` admitted by schema | `tools/registry/greenhouse.ts#greenhouseToolEntries` | source-verified | Pass |

## Trace

- **Public tools/actions:** `build_protected_structure`, `manage_greenhouse action:enable|climate|status|scout|beneficials`.
- **Handler:** structure build derives capital from a published table, writes a NAV-bearing record and field `covered` seam; climate handler validates mode and writes climate state.
- **Engine mutation:** structure record with id/condition/resale value, field coverage, climate humidity/temperature targets.
- **Night caller:** `advanceGreenhouseNight` in the labor Night composer; `advanceProtectedNight` in the scheduler Night automations; energy postings through the finance/labor Night paths.
- **Observation:** structure/climate status; `assertGreenhouseState` checks protected-field bounds at commit.
- **Ledger/NAV:** capital debit at build, nightly energy charges, condition-scaled resale value in NAV.

## What works

Protected structures are real assets: build posts capital, Night passes bill energy and drift humidity/condition, and `frostBufferC`/`protectedYieldFactor` feed crop settlement via agronomy. The field-bound invariant keeps structure seams consistent.

## What is broken or missing

The prompt expects `advanceProtectedNight` to be called through `createLaborSystem`; current source calls it through `runNightAutomations` inside `runScheduler` instead. A live caller exists, but the owner differs from the cited symbol — an important stale-citation finding for an agent following the prompt's map. No runtime probe verified that nightly energy is actually debited on an owner-only farm.

## Fix

Either call `advanceProtectedNight` from `engine/labor-system.ts#runNightDomainPasses` alongside `advanceGreenhouseNight` (single Night owner), or update the design doc to name `runNightAutomations` as the owner. Add a regression asserting one energy posting per Night for one covered acre.

## Regression scenarios

- **Positive:** build a structure, enable climate, run Night → condition/humidity update and one energy posting; frost buffer protects an early stand.
- **Negative:** building a second structure on the same field returns `DUPLICATE_INSTALL` with no capital debit.
