# Stage 2 — Nightly aging

Design intent: storage quality must actually change each night and be wired into the season loop.

Current source: `advanceStoredCropQuality` (`engine/crop-quality.ts:1005`) is called nightly from `engine/agronomy.ts:1599`. It computes regrades at `crop-quality.ts:1198,1224` via `grainGradeAfterStorageDays` (definition `:1863`). Independently, `market-system.ts` Night pass calls `ageStoredGrainGradesNight` (`:101`, called `:474`, which calls `grainGradeAfterStorageDays` at `:129`) and also writes a settlement grade using `grainGradeAfterAging` (`markets.ts:968`, called `market-system.ts:454`) and `settlementGradeAfterStorage` (`elevator.ts:1065`, called `:461`).

Verdict: **works, but fragmented (F17-01, Medium).** All three writers have complementary skip rules (bushel/root/forage/flower/unknown-storability guards), yet no receipt identifies which writer acted. Fix: stamp `storageQuality.lastGradeWriter` and emit a nightly grade-change notice. [source-verified]
