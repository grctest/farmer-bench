# Stage 6 — Live path versus advisory (`pit`)

All statements **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|---|
| Live Night path | `advanceManureStorageNight` exported and called each Night from the finance composer. | `manure-storage.ts#advanceManureStorageNight` `:559-701`; `finance-system.ts:48` import, `:186` call. | source-verified | Pass |
| Single generation authority | Night fill uses the herd-pool delta (`manureReconciliation().fillKg`); no second estimate drives settlement. `dailyManureKg` is a labelled estimator for readouts/forecasts only. | `manure-storage.ts#manureReconciliation` `:447-466`, call `:568`; `#dailyManureKg` `:528-536`; tool status labels `:219-222`. | source-verified | Pass |
| Pooled draw | Applications and hauls draw the shared herd pool and stored volume together; `removeManureFromPool` also adjusts the last-herd snapshot so a field draw cannot mint storage mass next Night. | `manure-storage.ts#removeManureFromPool` `:403-440`, `#drawManureFromStorage` `:472-506`; `manure.ts:711-719`. | source-verified | Pass |
| Scope-guardrail helpers | `manureStorageSafe` has live callers in `manure-storage.ts#manureAlerts` (`:1200`) and `tools/registry/manure.ts#applyManure` (`:619`); it is not merely re-exported. `manureReconciliation` supplies generation and pooled draw. | `manure-storage.ts:1197-1213`; `manure.ts:615-633`; `engine/operational-rule-helpers.ts` re-export is not the only caller. | source-verified | Pass |
| Advisory only where honest | `dailyManureKg`, `daysToFull`, `applicationRules`, `wasteCollectionDue` status are read/forecast surfaces; they are labelled and do not post ledger entries. | `manure-storage.ts#daysToFull` `:703-722`; `manure.ts:720-796`; `tools/registry/operations.ts#get_waste_status` `:74-...`. | source-verified | Pass |

## Complete trace

- **Public tool / exact schema.** No tool directly invokes the Night path; the agent's live levers are `manage_manure` (register/status/haul/sell/pile/turn/apply) and `apply_manure`, with schemas in stages 1/3/5. **source-verified.**
- **Registration / availability predicate.** `advanceManureStorageNight` no-ops without the `manureStorage` seam or with zero facilities (`manure-storage.ts:564-565`), keeping a minimal run's hash stable. **source-verified.**
- **Handler / engine mutation.** See stage 2 for the seven-step Night mutation. The key live-path facts: generation comes from one pool delta; overflow fine and clamp loss are settled in the same pass; windrow cure and labour are booked there; last-herd snapshot is restated from the post-draw pool. **source-verified.**
- **Scheduler / Night caller.** `createFinanceSystem` composer order (hash order) places `structuresWearNight` at `:161` and `advanceManureStorageNight` at `:186`; MMP/waste sweeps at `finance/lending-night.ts:126,168`. **source-verified.**
- **Persisted state / invariants.** `levelKg`, `massLedger`, `manureStorageLastHerdKg`, `manureOverflowMarks`, cured windrows; invariants at `state/invariants.ts:200-201`, `manure-invariants.ts:322-375`, `invariants-extra.ts:1376-...`. **source-verified.**
- **Observation / alert.** Status read publishes both estimator labels; `manureAlerts` reads reconciliation/cadence/turn-due; `buildObservation` publishes storage and mass ledger. **source-verified.**
- **Ledger / NAV settlement.** All Night charges post through `pay`/`postLedgerEntry`; NAV reads the facility record and condition. **source-verified.**

## Verdict

**Pass.** The prompt's post-remediation note is confirmed: the Night path is live from `finance-system.ts`, guardrail helpers have real callers, and there is one generation authority with labelled estimators. No helper is merely re-exported to fake a loop. **source-verified.**

## Resolved since prior audit

The prior report already recorded "Night path live / single generation authority / honest helpers"; current source matches. **historical** lead only.
