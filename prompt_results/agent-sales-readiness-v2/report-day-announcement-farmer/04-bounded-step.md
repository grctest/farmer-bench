# 04 · Bounded step — `reportStepBps` seeded step within the published band

**Verdict: PASS with F-03 (year-invariant)** `[source-verified]`

```ts
export function reportStepBps(seed, reportId, day, bandBps = 200) {
  const draw = uniform(seed, 'markets.report', day, `report:${reportId}`, 0);
  return Math.round((draw - 0.5) * 2 * Math.max(0, bandBps));
}
```
`src/farmbench/engine/market-rhythm.ts:60-68`.

- **Bounded:** `(draw−0.5)·2·band` with `draw ∈ [0,1)` ⇒ step ∈ [−band, +band]
  bps after rounding. Symmetric — favourable and adverse announcements are
  equiprobable; there is no directional drift to harvest, only timing optionality.
- **Seeded/deterministic:** isolated `markets.report` stream; the finance Night
  passes the session seed (`engine/finance-system.ts:156,201` via `systemSeed`).
- **Year-invariant (F-03):** the draw key is `(seed, 'markets.report', day, reportId)`
  — **no yearIndex**. Since each report's day is fixed, the same report draws the
  identical bps every year of a multi-year run. An agent (or memory tool) can
  learn "day 250 always +X bps" in year 1 and exploit it forever. `cashBidCents`
  shares the stream with a `bid:${crop}` key (`market-rhythm.ts:144-151`) — no
  collision with report keys.
- **Application math:** `prices[key] = max(1, round(current · (1 + bps/10000)))`
  per affected crop; multiple reports due the same day would sum bps
  (`market-rhythm.ts:96-109`) — no two reports share a day today, so the sum
  branch is latent.

Fix pointer: F-03 — fold `yearIndex` into the draw coordinate (coordinate-format
change; note hash impact in the fix, cf. `rngPhaseCoordinate` usage elsewhere,
e.g. `engine/markets.ts:490`).
