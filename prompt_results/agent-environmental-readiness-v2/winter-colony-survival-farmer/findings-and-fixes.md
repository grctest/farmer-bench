# Findings and fixes - winter colony survival

Ranked Critical / High / Medium / Low. All findings are **source-verified**;
no runtime probe was performed.

Summary: 0 Critical, 0 High, 3 Medium, 2 Low.

---

## F37-01 (Medium) - Live winter ration (15 kg) contradicts the calibrated 60 lb reserve

- Evidence class: source-verified.
- Location: `src/farmbench/catalog/data/apiary/apiary.json` (19) read by
  `src/farmbench/engine/bees.ts` (1141-1143, 1445-1469) versus
  `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_APIARY`
  (375-386) and `#calibratedWinterRationKg` (415-417), used only as a fallback
  in `#winterLossFraction` (461).
- Why: the tick feeds and measures deficits against 15 kg, while the calibrated
  band says 60 lb = 27.2 kg per hive. A 15 kg colony has `feedShare = 0` and
  only the 30% base loss chance, while it holds barely half the calibrated
  reserve. Two calibration authorities disagree and the live one is the
  catalog.
- Exact fix: raise `winter_feed_target_kg` to the calibrated kg (about 27.2), or
  document why 15 kg supersedes the calibrated band and remove the unused
  helper; publish the basis in the feed response.
- Positive regression: a colony with 27 kg has a lower feed share than one
  with 15 kg under the same loss function.
- Negative regression: feeding to the (unchanged) target leaves the loss
  fraction unchanged.

## F37-02 (Medium) - `winterRisk` ignores queen status, withdrawal and the loss fraction; survivor marker is farm-wide

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees.ts#deriveWinterRisk` (356-367);
  `#createApiarySystem` survivor stamping (1618-1622).
- Why: a queenless colony with stores reads "low" risk even though queenless
  adds 0.15 to the loss fraction and drives 7.5%/week population loss
  (`bees.ts` 1191-1192, 1324-1327; `calibrated-livestock.ts` 467). The
  `springSurvivors <= 0` branch cannot fire on a live entry because the count
  is farm-wide and at least 1. `winterLossFraction` is not exposed before the
  day-365 roll.
- Exact fix: include `queenStatus`, withdrawal/treatment state and a published
  advisory `winterLossFraction` in the risk readout; replace the farm-wide
  survivor marker with a per-colony flag or drop it.
- Positive regression: a queenless stored colony reads high risk.
- Negative regression: a queenright, fully fed, low-mite colony still reads
  low.

## F37-03 (Medium) - Apiary drought severity is a hardcoded ladder (shared with the drought lens)

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees.ts` (1125-1135) versus
  `src/farmbench/engine/water-rights.ts#droughtSeverityForState` (310-319).
- Why: winter dearth and forage desiccation use event 0.8 / regime 0.6 /
  dry-streak values, not the persisted event severity band, so a light drought
  event hits the apiary as hard as a severe one while the published severity
  readout reports the band. This matters for winter feed deficits because a
  drought during the nectar season reduces stores going into winter.
- Exact fix: use `droughtSeverityForState` (regime fallback only when no event).
- Positive regression: apiary severity equals the published severity under a
  light drought event.

## F37-04 (Low) - Starvation can start on the day the reserve is exactly consumed

- Evidence class: source-verified.
- Location: `src/farmbench/engine/bees-winter-storage.ts` (72-88);
  `src/farmbench/engine/operational-rule-helpers.ts#beeFeedTicksRemaining`
  (78-92).
- Why: the ETA is computed from the post-consumption reserve, so a colony that
  exactly covered today's ration has ETA 0 and starts the starvation debit and
  population decline that same tick, before it is actually out of feed.
- Exact fix: evaluate starvation on the reserve at the start of the next tick
  (or require `feedEtaTicks < 0`).
- Positive regression: exact-ration day adds no starvation tick.

## F37-05 (Low) - `beeFeedTicksRemaining` can return `Infinity`

- Evidence class: source-verified.
- Location: `src/farmbench/engine/operational-rule-helpers.ts` (88-90);
  persisted into `ApiaryState.beeFeedTicksRemaining` (`bees.ts` 1525).
- Why: `dailyFeedKg === 0` returns `Number.POSITIVE_INFINITY`, which is not
  JSON-safe for observation output. The current catalog target is positive, so
  it is latent.
- Exact fix: return a bounded sentinel (e.g. 9999) or omit the field.
