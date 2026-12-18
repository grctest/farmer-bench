# Stage 6 — Live path versus advisory (`lagoon`)

**Verdict: Pass.** **Evidence class: source-verified** (no runtime probe).

## Evidence matrix

| Gate | Status | Exact evidence |
|---|---|---|
| Night path live | Pass | `advanceManureStorageNight` has a real caller: `finance-system.ts:48,186`, inside `createFinanceSystem().run`, night-gated (`:139-142`). |
| Largest overflow fine state-derived | Pass | `MANURE_STORAGE_KINDS.lagoon.overflowFineCents = 18,000` (`manure-storage.ts:91`) > pit 12,000 > stockpile 8,000; selected by persisted `facility.kind` at `:596`, never from a caller argument. |
| Guards live | Pass | `manureStorageSafe` has live callers in `apply_manure` (`tools/registry/manure.ts:617-624`), `manureAlerts` (`manure-storage.ts:1199-1204`) and observation; `manureReconciliation` is the single Night generation authority (`:568`). |
| Single generation authority | Pass | Night fills from `manureReconciliation.fillKg`, not a second per-head estimate; the per-head `dailyManureKg` is labelled `calibrated_per_head` in status while the Night figure is labelled `herd_pool_delta` (`tools/registry/manure-storage.ts:216-222`). |
| Documented-but-uncalled helpers | Pass (none among audited set) | Every named helper has a live caller: `manureAlerts` → `observe-views.ts:5062`; `mmpCadenceView` → `observe.ts:3857`, `manure-storage.ts:1225,1367`; `wasteCollectionDue` → `tools/registry/operations.ts:144,152`; `deadStockDeadlineHours` → `livestock-husbandry.ts:1572`, `predation.ts:837`, `observe-views.ts:1609`; `pollutionLiabilityCents` → `waste-system.ts:342,1106`; `daysToFull` → `tools/registry/field-work.ts:983`, `manure-storage.ts:1188`, `observe.ts:3897`. |

## Complete trace

- **Live Night path.** `finance-system.ts:186` calls `advanceManureStorageNight(next, ctx.clock, ctx.seed)` after `advanceConsultationNight`/`advanceAdviceNight` and before `advanceMarketRhythmNight`, inventory carry and `covenantsNight`. Order is hash order (`finance-system.ts:1-4,124-193`). Overflow fines therefore reach cash before the covenant/insolvency check.
- **Fine authority.** `pay(next, clock, MANURE_STORAGE_KINDS[facility.kind].overflowFineCents, ..., 'fines')` (`manure-storage.ts:592-599`). The value is looked up from the persisted facility kind; the schema's `kind` enum is validated at registration (`:350-352`, `tools/registry/manure-storage.ts:188-190`), so a caller cannot register a fake kind with a chosen fine.
- **Real mutation.** The Night pass writes `facility.levelKg`, `massLedger`, `manureOverflowMarks`, `manureStorageLastHerdKg`, a stable notice, cash and ledger. `apply_manure` and `applyFinishedCompost` are synchronous real mutations (Stages 3 and 5). No branch merely re-exports a helper without calling it.
- **Advisory-only surfaces, honestly labelled.** `applicationRules` on `apply_manure` is a "display-only projection" (`tools/registry/manure.ts:720-723`); `daysToFull` is a projection from persisted levels; `MANURE_PROVISIONAL_FREEBOARD_PCT` is labelled estimate/low and used only for alerts/safety (`manure-storage.ts:1155-1161`); `dailyManureKg` vs `nightFillKg` are labelled with distinct estimators (`tools/registry/manure-storage.ts:216-222`).
- **Exact source symbols.** `createFinanceSystem`, `advanceManureStorageNight`, `MANURE_STORAGE_KINDS`, `manureReconciliation`, `manureStorageSafe`, `noticeEnablingTool`.

## Caveat

Static evidence only. Whether a fixed-seed dispatcher run reaches an overflow episode and posts the 18,000¢ fine was **not re-probed** (no runtime probe authorized).
