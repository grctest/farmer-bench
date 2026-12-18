# Verification - grain storage and drying

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeats `2`, `3` specified, not executed) |
| Ruleset | `standard` |
| Opening scenario | canonical `standard` (`buildStartingState`) |
| Observability | `full` |
| Livestock detail | `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730 for carryover) |

Evidence classes: **source-verified** (code read), **committed-artifact**
(catalog/docs), **runtime-probed** (none), **historical** (prior folder reports).

## Source-derived checks (performed, no execution)

| Check | Expected | Source result |
|---|---|---|
| Equipment catalog has no dryer id | 36 machine ids, none a grain dryer | confirmed in `src/farmbench/catalog/data/equipment.json` (36 ids) |
| Dryer capacity authority | `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR = 500` | `src/farmbench/engine/drying.ts` L372 |
| Per-call cap | `MAX_DRYER_BUSHELS_PER_CALL = 500 * 10 = 5,000` | L379-380 |
| Air ceilings | generic 60 C; dry bean 35 C | L1893, L1902, L1908 |
| Mycotoxin sample threshold | coefficient 0.02, sample at index 50 | L1236-1238 |
| Co-storage share/cap/isolation | 0.25, 25 points, 500c | L1481, L1484, L1491 |
| Bin-prep window and multipliers | 180 days, 0.6/0.45/1.0, 2,500c, 2 h | `storage-logistics.ts` L338-350 |
| Silo heating loss rate | 0.002/day, gate 20%/20 C/24 h | `storage-logistics.ts` L1018-1030, L1130 |
| Wet-bin spoilage rate | 0.001/hour | `drying.ts` L610 |
| Mixing limit/share | 2 points, `min(0.25,(spread-2)*0.04)` | `storage-logistics.ts` L1153, L1217-1223 |
| Failed spoilage step | 0.25, capped 2x | `infrastructure-assets.ts` L1188, L1203-1231 |
| Pest constants | bait 4,000c, growth 2 (+2 wet), spread 40, fresh 90 d, cap 100 | `storage-logistics.ts` L352-372 |
| Dust constants | advisory 40, refusal 60, cleanup 7,500c, credit 25, window 7 d | `infrastructure-assets.ts` L1952-1970 |
| Explosion bounds | condition <= 25 pts, lot share <= 0.1, chance <= 0.05, liability 25,000c | L1972-1986 |
| Dryer service cost | 15,000c | L2473 |
| Opening structures | hopper 1,000 bu, cond 70, resale 800,000c, no asset link | `scenario.ts` L113-162 |
| Opening assets | `grain_bin` due 160, `silo` due 210, no structure links | `scenario.ts` L190-196; `infrastructure-service.ts` L41-60 |
| Opening dryer | absent; no creation path | `scenario.ts#buildStartingState`; no `dryer:` constructor anywhere |
| `serviceDryer`/`dryerServiceAdjustedBatch` callers | none in `src/`, `tests/`, `scripts/` | confirmed (definitions only) |
| `cleanStorageStructure` callers | none | confirmed (definition + notice text only) |
| `authorizeStorageEntry` callers | none | confirmed (definition + comment only) |
| `storagePestBuyerGate` callers | haul completion only | `crop-haul.ts` L538 |

## Authorized probes

None. No runtime probe is authorized for this audit, so none was run. No
deterministic public-dispatcher call, hash capture, test, lint, typecheck,
`lat check`, full check or live model provider was executed.

## Replay / year-boundary assertions (source-derived)

- `clock.ts#advancePhase` (L122-130) increments `yearIndex` at day 365 and writes
  nothing else; no state-reset writer exists at rollover.
- `drying.ts#dryingBatchId` is derived from lot id, year, day, ticks, start and
  target moisture, so a replay mints the same batch id; `dryerBatchOnceKey` and
  `dryerBatchFeeOnceKey` then block a second fuel/fee post; `recordFinishedDryingBatch`
  returns the finished record instead of progressing it again.
- `drying.ts#assertDryingBatchState` rejects duplicate batch ids, live batches
  naming a missing lot, out-of-range moisture and impossible status; the queue is
  canonical-omitted when absent and capped at `MAX_DRYING_BATCHES = 24`.
- `binPrepStampMatchesYear` requires the same `yearIndex`, so a prep stamp
  persists but stops pricing at rollover (documented year-scope, F-06-08).
- `failed` asset flags, `pestContaminated`, `wetHoldingHours`, `storageQuality`,
  `aerationEquilibriumTargetPct` and `coStoredMateRiskIndexes` have no rollover
  reset; they clear only through a paid repair/bait/dry/move.
- Explosions may repeat on different Nights by design (one bounded draw per
  structure per Night, unique notice id), but no double post inside one Night
  or a replay was found.
- `computeNav` and `forcedLiquidationNav` read the same persisted structures,
  infrastructure assets and inventory; holding vs forced marks differ only by
  the published haircut table.

## Positive/negative scenarios (source-derived)

- N1: wet fill without drying -> wet clock advances, mycotoxin reaches 50,
  Night shrink and heating post; no silent reset.
- N2: fresh store beyond 2 points -> `BIN_MOISTURE_SPREAD`, state unchanged;
  transfer path bypasses the refusal but Night prices the mixing share.
- N3: overfill -> `UNSAFE_STORAGE`; entry oxygen defaults to 21% with no probe.
- N4: storm on a failed asset -> condition loss, `failed`, 1.25x Night shrink
  only for lots in a linked structure; repair restores.
- N5: dry beans at default air -> heat damage; generic >60 C path unreachable.
- N6: carryover -> no regrade or reset; prep year-scope ends.
- N7: structure sale -> condition-scaled auction net, NAV moves once.
- N8: pest-contaminated lot sells at spot (bypass) while haul refuses.
- N9: dust explosion -> bounded loss and liability; dust cleanup unreachable.
- N10: co-store -> mate uplift; isolation 500c once clears it.
- P1-P3: prep/aerate/dry, inspect/repair/transfer, protect before storm each
  improve state for a real, once-keyed cost.

## Explicit non-re-probed statement

Runtime was **not** re-probed. No tests, lint, typecheck, `lat check`, full checks
or live providers were run. Every verdict in this folder is source-verified or
committed-artifact; there are no runtime-probed claims and no historical report
is treated as current truth.
