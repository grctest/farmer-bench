# Stage 5 — Shelf life

**Verdict: Partially functional** (source-verified; not runtime-probed).

Scope: `advanceProcessingNight` through the shared Night pass, dated shelf life, one-time expiry
haircut, storage conditions, `get_value_added_status`. Spoiled goods stay observable and cannot
bypass sale gates, and the haircut cannot apply twice. Two gaps remain: the storage-temperature
shelf-life multiplier has no live caller (VA-04), and mirrored expiry deadlines go stale (VA-05).

## Evidence matrix

| Gate | Surface | Handler / engine | Persisted state & invariant | Observation | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|
| Executed | `advanceProcessingNight` | `value-added-processing.ts:1299`, called by `runNightDomainPasses` (`labor-system.ts:565`) only when `isNight`, on both owner-only and hired-labour paths | expiry ordinal = produced day + `effectiveShelfLifeDays`; only `!batch.spoiled` batches are haircut, so a second Night cannot repeat it (`:1324-1328`) | `valueAddedAlerts` spoilage + pending-expiry alerts; `get_value_added_status` `spoiled`, `shelfLifeRemainingDays`, `spoilageSharePct`; notice `VALUE_ADDED_BATCH_EXPIRED` with `dueYearIndex`/`dueDay` and enabling `dispose_expired_finished_good` | 60% write-down (`SHELF_LIFE_SPOILAGE_SHARE = 0.6`): `losses` debit / `inventory` credit (`:1345-1366`), cash-neutral | source-verified |
| Executed | `advancePostharvestNight` | `postharvest.ts:759`, called at `labor-system.ts:567` | applies to graded lots only, skips `gradedSpoiled === true`, uses one expiry authority `gradedLotExpired` | `postharvestAlerts`; `get_postharvest_status` `spoiled`/`gradeAgeDays` | same 60% `losses`/`inventory` write-down | source-verified |
| Effective | Sale gate | `finishedGoodSaleGate` (`value-added-processing.ts:667`) | returns `EXPIRED_PRODUCT` when `batch.spoiled` or `now >= produced + effectiveShelfLifeDays`; also `TRACEABILITY_INCOMPLETE` and `WITHDRAWAL_ACTIVE`; `gradedLotSaleGate` (`:486`) for graded lots | all outlets call the gate: `sell_product`, `sell_direct`, `settle_specialty_contract`, donation (`community.ts:418-445`), limit-order Night fill (`market-system.ts:1793`), and history concentration | none | source-verified |
| Recoverable | Disposal | `disposeExpiredFinishedGood` (`:1413`) and `disposeExpiredGradedLot` (`postharvest.ts:818`) | removes lot + (processing) batch; writes off remaining book value and posts `LOT_DISPOSAL_COST_CENTS` once via `postOnceKeyedLedgerEntry`; refused on a pledged lot | `get_value_added_status` names `dispose_expired_finished_good` when `spoiled` | `losses` debit for book value + disposal cost; `inventory` credit; `cash` credit for disposal cost | source-verified |
| Gap | Storage conditions | `finishedShelfLifeMultiplier` (`:614`) reads `lot.storageStructureId` → 1.5/1.2/0.75 | no public tool assigns a `processed_*` kg lot to a temperature-controlled structure (`hold_flowers` requires ornamental bunches, `storage.ts:1884`; bin/root paths require bu/cwt) | multiplier always evaluates to 1 for finished goods | — | source-verified |
| Gap | Deadline wall | `recordNightNotice` (`:353`) mirrors to `state.scheduled` (`:388`) | rows are never removed when the batch sells/disposes; `scheduledDeadline` maps no enabling tool for value-added kinds | permanent overdue deadline row after sale | — | source-verified |

## Trace

1. **Night call.** `runNightDomainPasses` calls `advanceProcessingNight` then
   `advancePostharvestNight` before the labour-compliance and emergency passes. Both are reached
   only on the Night phase (`isNight`) and run on owner-only farms as well as hired-labour farms.
2. **Expiry and one-time haircut.** For each active batch (output lot still positive quantity),
   the engine computes the expiry ordinal from the production day and the effective shelf life.
   Only batches not already `spoiled` and past (or at) the ordinal are haircut: the lot value is
   multiplied by `1 - 0.6`, a cash-neutral `losses`/`inventory` journal entry is posted for the
   difference, the batch is marked `spoiled: true`, and an expiry notice is recorded. The
   `!batch.spoiled` guard means a replayed Night on the same state cannot apply a second haircut,
   and `gradedSpoiled` plays the same role for graded lots.
3. **Monitoring.** Active batches inside the 7-day window receive a pending notice
   (`NOTICE-VALUE-ADDED-EXPIRY-DEADLINE-<batch>` or `...CURE-DEADLINE-...`) with
   `cropYearDeadline` fields, mirrored to `state.scheduled`. `valueAddedAlerts` produces the
   pending-expiry and spoilage alerts; `get_value_added_status` reports remaining days and
   spoilage share.
4. **Sale gate.** Every public finished-good outlet calls `finishedGoodSaleGate`, which returns
   `EXPIRED_PRODUCT` for a spoiled batch or a passed shelf life, before any cash or inventory
   move. Graded post-harvest lots are gated by `gradedLotSaleGate`.
5. **Disposal.** `dispose_expired_finished_good` dispatches by id form: graded ids go to
   `disposeExpiredGradedLot`, processed ids to `disposeExpiredFinishedGood`. Each removes the lot
   (and the batch for processed), posts remaining book value plus the disposal fee once, and
   frees batch capacity. It refuses until the Night pass has stamped `spoiled` (VA-07) and
   refuses a pledged lot.
6. **Storage condition.** `finishedShelfLifeMultiplier` is implemented and read by both the
   sale gate and the Night pass, but no public tool can set `storageStructureId` on a
   `processed_*` kg lot: flower cooling accepts bunches only, grain bins require bushels, and root
   storage requires root crops. The mechanic is therefore dead in the value-added loop (VA-04).

## Findings

- **VA-04 (Medium):** unreachable storage-condition shelf-life multiplier.
- **VA-05 (Medium):** mirrored expiry deadline rows go stale after sale/disposal and lack an
  enabling tool.
- **VA-07 (Low):** on the expiry day the status/alert wording recommends selling while the sale
  gate blocks it, and disposal refuses until the Night pass sets `spoiled`.

