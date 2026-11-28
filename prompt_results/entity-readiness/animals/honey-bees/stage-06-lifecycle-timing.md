# Stage 6 — Lifecycle and seasonal timing

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. No finding (verified current).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Nectar days 60–240; treatment day 42 + 14-d withdrawal; requeen 25 d; winter loss 25–35% | `catalog/data/apiary/apiary.json`, `engine/bees.ts:263/:325`, `engine/bees-winter-storage.ts` | source-verified |
| `deriveSplitReady` gates splits on population/health/season | `engine/bees.ts:252` | source-verified |
| `deriveWinterRisk` publishes actionable risk | `engine/bees.ts:263` | source-verified |

## Full trace

- **Public tool/schema:** `manage_bees action=split/establish/treat/plan_move`.
- **Registration/availability:** split requires ready colony; season gates via `apiaryBloomActive`.
- **Handler:** `deriveSplitReady` (`:252`) checks persisted state; `deriveWinterRisk` (`:263`) publishes band.
- **Engine mutation:** split creates new colony record; timing penalties from early/late establishment.
- **Scheduler/Night:** nightly via `runTick`.
- **Persisted state/invariants:** colony records; `assertApiaryContracts`.
- **Observation/alert:** winter-risk/split-readiness disclosures.
- **Ledger/NAV:** establishment cost once; split hive value as residual asset.
- **Exact symbols:** `deriveSplitReady` `bees.ts:252`; `deriveWinterRisk` `:263`; `apiaryBloomActive` `:562`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Full establishment→treatment→harvest→winter→split cycle fits 365 d (source arithmetic). Split/winter gates live (pass). Too-early/too-late timing penalties consequential (pass at source).
