# Stage 3 — Reproduction (cow)

**Stage verdict:** Partially functional.

**Scope:** `manage_livestock breed/parturition/calving/pregnancy_check/assist_birth/colostrum`, `give_colostrum`, `schedule_sync_protocol`, `transfer_embryo`, `cull_advice`; breeding windows, gestation, Night resolution, newborn/colostrum state, dystocia recovery and cull economics.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry`, `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` | source-verified | Breeding actions registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts:479-511` | source-verified | Livestock-domain gating. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified | Action switch. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:68` | source-verified | Breeding/colostrum mutations. |
| Engine mutation | `src/farmbench/engine/livestock-breeding.ts#advanceGestation`, `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` | source-verified | Dated gestation/AI. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts:553` | source-verified | `advanceReproductionNight` called nightly. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified | Birth/colostrum records bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts:1040` | source-verified | Calving/dry-off notices. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Vet/pregnancy-check postings derive cash. |

## Positive path

Breeding writes a dated pregnancy; `advanceGestation` and `advanceReproductionNight` resolve births at Night, with colostrum state and vet fees posting to cash.

## Negative / guard path

`updateLivestock` reduces head on calving mortality/dystocia without writing down `valueCents` (`livestock.ts:291-303`), so a zero-head herd can retain full book value. Rebreeding state on a zero-head herd is not cleared by that function.

## Findings

- COW-04 (Medium): mortality/disposal value retained — [findings-and-fixes.md](findings-and-fixes.md).
