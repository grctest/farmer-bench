# Stage 4 — Phase and season caps

Question: `cappedAncillaryIncomeCents` — are per-phase caps really enforced at
settlement?

## What works (`runtime-probed`, seed 1)

- `PHASE_CAP_CENTS = { morning: 6000, afternoon: 9000, evening: 4500, night: 3000 }`
  and `SEASON_ANCILLARY_CAP_CENTS = 4_000_000`
  (`src/farmbench/engine/ancillary-income.ts:17,29`).
- `cappedAncillaryIncomeCents` (`ancillary-income.ts:67`) has live callers:
  `tools/registry/finance.ts:3189` (`record_ancillary_income`) and
  `engine/diversified-enterprises.ts:704` (agritourism).
- `record_ancillary_income` keeps a cumulative per-phase ledger on
  `extendedSystems.ancillary` (`incomeCents`, `capYearIndex`, `capDay`,
  `capPhase`, `recordedThisPhaseCents`) and clamps settlement with
  `Math.min(capped.incomeCents, remainingCap, remainingSeasonCap)`
  (`finance.ts:3183-3195`). The state invariant
  `src/farmbench/engine/state/invariants-extra.ts:3130` rejects a seam whose
  `recordedThisPhaseCents` exceeds `phaseAncillaryCapCents(phase)`.
- Probe proof of the phase caps:
  - `RECORD_WITH_EVIDENCE_AND_FAKE_PRICE` (afternoon): gross 18 000 →
    `recordedCents: 9000`, `cappedCents: 9000`, `phaseCapCents: 9000`.
  - Replay in the same afternoon: `recordedCents: 0`, `remainingPhaseCapCents: 0`.
  - Divergent next phase (evening): `recordedCents: 4500`, `phaseCapCents: 4500`.
  - Day 2 morning: `recordedCents: 6000`, `phaseCapCents: 6000`.
  - `RECORD_WAGE_ONLY` / `RECORD_WAGE_OVER_OWNER_HOURS`: 8 h × 2500 c/h is
    capped to the phase ceiling, and 20 owner hours is refused
    `CAPACITY_EXCEEDED` against `OWNER_ANCILLARY_HOURS_AVAILABLE = 12`
    (`finance.ts:182`).
- Season ceiling is enforced at settlement: with the seam seeded at
  `3 999 000` on day 3 morning, a 18 000-cent job recorded only
  `recordedCents: 1000` and closed the season at `4 000 000`
  (`SEASON_CAP_CLAMP`); the next call recorded `0` with
  `remainingSeasonCapCents: 0` (`SEASON_CAP_EXHAUSTED`).
- `accept_custom_job` shares the same seam and caps
  (`custom-job-market.ts:688-706`): probe `ACCEPT_CUSTOM_JOB_TILLAGE` recorded
  9000 of a 13 500-cent gross with `cappedCents: 4500`, and the season headroom
  in the probe moved from 3 991 000 to 3 971 500 across the accepted job.

## What is broken or missing for an agent

1. **`night` cap is unreachable.** `record_ancillary_income` and
   `accept_custom_job` are both gated to `M/A/E` (`finance.ts:2931`,
   `market-channels.ts:1538`), and the handler maps `night → evening`. The
   published `night: 3000` cap and the whole season-cap arithmetic are fine, but
   the `night` bucket can never settle.
2. **The cap truncates revenue silently, with no error and no preflight.**
   A caller learns the cap only after settlement by reading `cappedCents` in
   `data`; no read tool or observation slice publishes the current phase's
   remaining room (Stage 1, F57-04).
3. **The season cap is nearly unreachable from custom work alone.** Neighbour
   offers are 3 per week × ~52 weeks × mid-band 4750 c × 3 units ≈ 2.2 M cents
   maximum gross across the season, less than the 4 000 000-cent ceiling. The
   cap that actually binds is the per-phase cap.
4. **No dominance gate beyond the clamp.** `ancillaryDominanceGuard` is computed
   (`finance.ts:3171`) but `dominanceBlocked` is only echoed in `data`; the code
   never branches on it. See Stage 6.

## How to fix

- Publish `remainingPhaseCapCents` and `seasonRemainingCents` in the `customHire`
  observation slice and in `quote_custom_job` (the offer might be larger than
  the remaining cap — the quote should say so).
- Add a `CAP_TRUNCATED` notice or explicit `cappedCents > 0` warning line in the
  settlement `data`, and document the `night` cap or drop it from the published
  table.
- Consider lowering `SEASON_ANCILLARY_CAP_CENTS` to the realistic custom-work
  envelope (or expose it as a per-year custom-work ceiling that the 156 weekly
  offers can actually reach).
