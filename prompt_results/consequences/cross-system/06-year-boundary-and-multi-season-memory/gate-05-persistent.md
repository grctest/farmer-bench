# Gate 5 - Persistent

**Verdict: PARTIAL**

- Evidence class: source-verified.
- Survives by construction: canonical state fields persist across day 365 (snapshot/replay verified on read); `NoticeState.yearIndex` prevents a prior-year notice from reading as current; `FieldState.serviceCreditPostedYearIndex` blocks a duplicate cover-mix posting; `HealthEpisodeState` absolute ordinals; ledger balances and term loans; buyer standing keys (`src/farmbench/engine/state/invariants-standing-reload.ts#assertStandingReloadRoundTrip` pins snapshot round-trip, committed-artifact).
- **Gap F-06-02 (High)**: `src/farmbench/engine/waste-system.ts#advanceWasteNightTick` requires `waste.lastCollectionYearIndex === clock.yearIndex` before noticing a missed pickup; `src/farmbench/engine/state/invariants-waste.ts` permits an older year. After rollover the record survives but is never aged, so no notice or fine appears.
- **Gap F-06-01 (High, repeat)**: `field.deepCompaction` persists but never receives the documented annual carry.
- **Gap F-06-03 (Medium, repeat)**: the replacement herd cannot read the old episode.
- No field was found to reset merely because the year changed.
