# 02 — Forecast variables (prompt §3.2)

Question: does `ForecastVariable` actually include a price variable, or only
weather variables (the named suspect seam)? **Evidence: source-verified.
The suspect seam is STALE — price is included.**

- Union: `engine/info-state.ts:128-133#ForecastVariable` =
  `'tMaxC' | 'tMinC' | 'precipMm' | 'rainProbability' | 'price'`;
  `isPriceForecastVariable:169` predicate; `ForecastSubmission:136-148`
  carries `subjectId` (crop for price) + optional `p10`/`p90`.
- Engine validation: `engine/marketing-plan.ts:332-342#createForecastSubmission`
  — price requires non-empty `subjectId` and positive value; weather ranges
  enforced per variable (`:343-359`).
- Tool parsing: `tools/registry/info-economy.ts:228#parseForecastVariable`
  accepts `price` plus aliases (`market_price`, `crop_price`, `price_cents`,
  `priceCentsPerBu`, … `:244-252`); subject gate
  `isPriceForecastSubject` (`marketing-plan.ts:87`) checks membership in
  `DEFAULT_PRICE_PROFILES` (19 keys incl. corn/soybean/wheat/cattle/hog/
  flowers, `:82-84`), with the allowed list returned on rejection
  (`info-economy.ts:1101-1105`).
- Lat agrees with current source (not with the prompt's suspicion):
  `lat.md/marketing-channels.md:51-53` describes price forecast validation
  and replay scoring with `PRICE_HISTORY_MAX_DAYS` 3650.

**Verdict.** Stage passes: a real price variable exists end-to-end
(type → engine validation → tool aliases → persistence). Residual gap is
subject authority: eligibility is the hard-coded default-profile table, not
the run's catalog crops — a catalog crop without a default profile cannot be
forecast (F-07-6 Low).
