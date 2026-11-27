# Stage 2 — Dating primitives

**Question:** do `addInfoDays` and `offsetInfoDays` advance dates correctly across the 365-day clock?

**Source-verified — yes.** `src/farmbench/engine/info-state.ts`:

- `#infoDate` (lines 257-265) rejects `yearIndex < 0` or `day` outside 1..365;
- `#addInfoDays` (268-277) computes `absolute = yearIndex*365 + day - 1 + days`, requires a non-negative safe integer offset, and returns `{yearIndex: floor(absolute/365), day: absolute%365 + 1}` — correct wrap into the next year;
- `#offsetInfoDays` (296-305) accepts signed offsets and clamps the absolute day at 0;
- `#compareInfoDates` (280-282) orders on the same absolute-day basis.

**Live callers:** `addInfoDays` is used at creation time by `createInstalledSensor` (`info-sensors.ts:129`), `createActiveSubscription` (`info-subscriptions.ts:108`), `receiveLetters` (`letters.ts:248`), `requestConsultation` (`consultation.ts:404`, 424), `get_advice` (`info-advice.ts:343`, 498), `market-advice.ts` pending expiry and `shop.ts`. `offsetInfoDays` is used by `get_advice` for `provisionalLabelDay` (`info-advice.ts:497`). No stale/duplicate implementation exists elsewhere.

**Verdict:** functional and single-authority. No finding.
