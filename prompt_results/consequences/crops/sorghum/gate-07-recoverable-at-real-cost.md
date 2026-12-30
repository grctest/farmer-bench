# Gate 7 — Recoverable at real cost

**Verdict:** Partially functional (source-verified). Drying/aeration, spray, tillage
and termination are reachable and charged once with residual damage. The prompt's paid
replant path is unreachable for sorghum (F-03), and the per-point wet dock that prices
un-dried sorghum is missing (F-02).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `manage_storage` (`dry_batch`, `aerate`, `prep_bin`), `spray_field`, `fertilise_field`, `terminate_crop`, `plant_field` (replant), `harvest_field` |
| Registration / availability | `TOOL_REGISTRY`; `manage_storage` actions `dry_batch`/`aerate` at `storage.ts:2294` |
| Handler | `storage.ts` dry/aerate handlers; `registry/field-work.ts`; `registry-work-order-planting.ts` replant branch |
| Engine mutation | `dryGrainLot` (`drying.ts`), `aerateGrainLot`, `applySprayWorkOrder`, `terminate_crop` clears `cropStand`, `plant_field replant:true` requires `stage:'failed'` or `replantRecommended` |
| Scheduler / Night caller | `settleAgronomyCharges` posts real costs; `advanceWetHoldingClocks` advances the wet clock; `aeration` budgets fan hours per day (`AERATION_MAX_FAN_HOURS_PER_DAY`) |
| Persisted state | lot `moisturePct`/`grade`/`storageQuality`, `dryingFeePaidCents` credit, work-order status, field `cropStand` |
| Observation / alert | `WET_HOLDING_LIMIT` / `SILO_HEATING` (`manage_storage`), `storage:aeration:<lot>` (`manage_storage`), `get_replant_advice` (returns `supported:false` for sorghum — F-03) |
| Recovery action | `dry_batch` (dryer fee + fuel), `aerate` (fan electricity, bounded 24 h/day), `spray_field` (chemical + application), `terminate_crop`, replant |
| Buyer/disposal gate | `settledLotPriceCents` re-grades dried lots (`grainGradeAfterDrying` with sorghum's safe band); refused lots go to `donate`/disposal |
| Ledger/NAV | `postLedgerEntry` once per service; `dryingFeePaidCents` credited once at settlement so drying is never billed twice |
| Symbols | `aerateGrainLot` (`drying.ts`), `grainGradeAfterDrying` (`crop-quality.ts:2996`), `dryGrainLot` (`drying.ts`), `replantTriggered` (`timing-curves.ts:559`) |
| Evidence class | source-verified; no runtime probe |

## Cost / residual model

| Recovery | Cost | Bounded once | Residual damage |
|---|---|---|---|
| `manage_storage dry_batch` | dryer rate × bushels × moisture points + propane tick | batch identity + `dryingFeePaidCents`; second settle credits, never re-bills | heat damage share if overheated; grade cannot exceed reconditioned band |
| `manage_storage aerate` | fan electricity (`120 c/h`) at engine exchange rate | 24 fan-hours/day ceiling on the lot | only reaches equilibrium; moisture above equilibrium remains wet |
| `spray_field` | product + application cost | per work order | spray damage, PHI, resistance stamp persist |
| `terminate_crop` | no refund of seed/N | one removal | field history and soil debit persist |
| Replant | fresh seed + N + fuel | not reachable for sorghum (F-03) | n/a |
| Un-dried wet sale (14–18 %) | no elevator drying fee/shrink (F-02) | n/a | high-moisture grade 12 % haircut only; mycotoxin/silo risk persists |

## Gap

`get_replant_advice` returns `supported:false` and `plant_field replant:true` cannot pass
the `replantRecommended` gate for sorghum because `REPLANT_TRIGGERS` has no `sorghum` row
and no default `targetPlantsPerAcre` is persisted (F-03).
