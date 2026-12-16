# Findings and fixes

Severity: **High** = blocks or mints value; **Medium** = reachable but wrong or
unobservable; **Low** = provenance/evidence debt.

## F1 (Medium) — A paid advice read can cost more than its 1% sale edge

- **Where:** `src/farmbench/engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS`
  (100) with `#adviceSalePriceMultiplier`; prices in
  `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`
  (`market_analyst` 50,000c, `crop_consultant` 15,000c).
- **Observed:** the maximum realized shift is ±1% of the lot quote, while a
  single analyst read costs 50,000 cents. A corn lot would need to be worth
  about 5,000,000 cents for the cap to cover the fee, and the noisy observation
  usually lands well inside the cap. The agent can therefore lose cash by buying
  advice, and nothing discloses the break-even lot size.
- **Fix:** publish the break-even notional (`cost / capBps`) beside each source,
  or scale the cap by source accuracy/cost; keep the hard cap. Do not raise the
  cap silently (it would change sale hashes).

## F2 (Low) — `get_info_value` and rumours are advisory-only

- **Where:** `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries`;
  `src/farmbench/engine/info-network.ts#seededBriefingRumours`.
- **Observed:** both surface information but mutate nothing and are not
  settlement inputs. This matches their documentation but meets the audit's
  advisory-finding rule.
- **Fix:** none required for correctness; optionally attach the latest rumour or
  info-value read to the advice signal so it can inform a bounded decision.

## F3 (Low) — Source accuracy/bias values are unregistered estimates

- **Where:** `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES`.
- **Observed:** no `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` row or calibration
  band binds the eight accuracy/bias pairs; `market-analyst-accuracy` and
  `market-analyst-bias` are in fact the two open calibration blockers
  (`src/farmbench/validity/calibration.ts#CALIBRATION_ACCEPTANCE_BLOCKERS`).
- **Fix:** keep the values but add the missing observations when operator data
  exists; the blocker registry already tracks them.

## Non-findings (checked, no defect)

- Advice observation hides truth and derives its band from published parameters.
- Rumour bands are published and seeded rumours reach observation.
- A stale/forged/wrong-crop `signalRef` fails before settlement.
- Caller prices are ignored by `sellSpotLot`.
