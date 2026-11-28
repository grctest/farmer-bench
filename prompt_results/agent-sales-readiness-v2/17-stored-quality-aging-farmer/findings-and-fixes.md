# Findings and fixes — stored-quality aging

Evidence tags: S = source-verified, R = runtime-probed, A = committed-artifact.

## Active findings

### F17-01 (Medium) — three nightly grade writers, no consolidated receipt [S]
`advanceStoredCropQuality` (`crop-quality.ts:1005`, called `agronomy.ts:1599`) writes `lot.grade` via `grainGradeAfterStorageDays` (`:1198,1224`); `ageStoredGrainGradesNight` (`market-system.ts:101`, called `:474`) writes via `grainGradeAfterStorageDays` (`:129`); the Night pass writes via `grainGradeAfterAging` (`markets.ts:968`, call `market-system.ts:454`) and `settlementGradeAfterStorage` (`elevator.ts:1065`, call `:461`). Fix: stamp `storageQuality.lastGradeWriter` and emit a nightly grade-change notice.

### F17-02 (Medium) — aging inputs not observable [S]
`daysInStorage` is computed in `market-system.ts:113-129` from `storedYearIndex`/`storedDay`, but the storage slice (`observe-views.ts:445-476+`) publishes only `grade`/`moisturePct`/storability, and the sales slice publishes the quote (`:672-673`) without a projected post-dry price. Fix: publish `daysInStorage`, `nextGradeThresholdDays`, `projectedSettlementCentsPerBu`.

### F17-03 (Low) — drying does not reverse day-based aging [S]
`grainGradeAfterDrying` (`crop-quality.ts:1837`) upgrades `high moisture` only; aged `US No. 3`/`sample` grades are untouched. Fix: document the limitation; add a reconditioning model only if product wants aged-grade recovery.

### F17-04 (Low) — no standalone dry tool [S]
Drying is inside `store_grain` (`storage.ts:1538`, actions `:1285-1293`) and can be refused with `UNSAFE_STORAGE` (`:690-703`). Fix: expose `dryerAvailable` in observation or add `dry_lot`.

## Resolved / now-fixed / verified-live
- **`advanceStoredCropQuality` is wired nightly**, not dead — `agronomy.ts:1599`. [S]
- **`grainGradeAfterStorageDays` reaches settlement** via `market-system.ts:129` and the persisted lot grade. [S]
- **Corrected stale citations:** regrade helper `crop-quality.ts:1863`; `settlementGradeAfterStorage` `elevator.ts:1065`; `grainGradeAfterAging` `markets.ts:968` (prior audit placed the latter two in `market-system.ts`). [S]
- **Caller prices rejected / engine quote authoritative** — `markets-tool-sell-spot.ts:187-199`. [S]

## Evidence boundary
No fresh 365-day `--seed 1` probe; published reference lens uses seed 3 (`deltaCents: 28940, pass: true`).
