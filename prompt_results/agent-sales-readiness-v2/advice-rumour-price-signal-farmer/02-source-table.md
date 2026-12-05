# 02 — Source table (prompt §3.2)

Question: does `PUBLISHED_ADVICE_SOURCES` carry real accuracy, bias and lag
values? **Evidence: source-verified. Yes — real, differentiated, and used.**

- Table: `engine/info-network.ts:53-134` — 8 sources:
  neighbour_coffee (.55 acc, .08 bias, 0¢, lag 1d), extension_bulletin
  (.78/.02/0¢/3d), crop_consultant (.86/.12/15000¢/1d, sells),
  herd_veterinarian (.90/.04/25000¢/1d), farm_lender (.72/.15/0¢/2d),
  equipment_dealer (.65/.20/0¢/0d, sells), market_analyst (.60/.10/50000¢/1d),
  paid_weather_service (.82/.01/2000¢/0d). Header documents provisional/
  unverified status (`:49-51`); lat `validity.md:29,37` records the
  `market-analyst-accuracy`/`market-analyst-bias` calibration bands as
  **unobserved blockers** — published, not yet evidence-backed.
- Consumers (values are load-bearing, not decorative):
  `adviceObservation` noise scale `1-accuracy` and bias pull
  (`info-network.ts:350-353`); `adviceQualityMultiplier:398` (accuracy−bias
  × conflict discount) feeds the tool's fidelity product
  (`info-advice.ts:531`); cost drives the fee gate/waiver
  (`info-advice.ts:441-466`); `lagDays` (subscription-adjusted via
  `advisedLagDays`) sets `dueAt` (`info-advice.ts:504,621`) and the noise
  staleness multiplier (`:545`).
- Sale-relevance caveat: **any** source can buy `topic:'price'` — including
  free neighbour_coffee (.55). `marketTopic` staging
  (`info-advice.ts:613-625`) has no source-kind gate. The expensive analyst
  buys accuracy (.60 vs .55 — barely) at 50000¢, so the price signal's
  economics favour free sources almost entirely (F-08-4 Medium).

**Verdict.** Stage passes on table reality; fails on source-topic fit
economics/gating (F-08-4) and on unverified calibration status (Info —
already tracked as validity blockers, not hidden).
