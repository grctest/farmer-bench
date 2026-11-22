# Stage 2 — Offer generation

`nextPollinationOffer` is a real, seeded generator, but its "timing" is the apiary's generic nectar season, not any crop's flowering. It never reads a field, a `cropStand`, or `stageForGdd`. The exact gap the audit was asked to check is confirmed: **offers follow a nectar-season window, so the agent has no way to time a contract to bloom through the offer surface.**

## What works

- `nextPollinationOffer` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:24-77`) returns a structured `PollinationOffer` (`:14-21`) with a deterministic `offerId` of the form `POLL-${yearIndex}-${startDay}-${endDay}` (`:67`), real `startDay`/`endDay` (`:69-70`), a seeded ±10% fee bid (`:61-65`), and `maxHives` computed from live, healthy, unreserved colonies (`:44-58`).
- The bid uses `uniform(context.seed, 'apiary', yearIndex, 'pollination-bid', 0)` (`registry-apiary-contracts.ts:63-64`) on the dedicated `apiary` stream — deterministic and replay-safe. [[lat.md/simulation#Determinism]]
- `maxHives` (`:52-58`) excludes colonies already reserved by accepted contracts for the target year, so two overlapping rentals cannot double-book the same hive.
- `offers` handles the missing-catalog and invalid-window cases explicitly (`registry-apiary-contracts.ts:96-119`) instead of throwing. [[lat.md/tool-domains#Result codes]]

## What is broken or missing for an AI agent

- **The window is a fixed catalog constant, not crop phenology.** `nextPollinationOffer` reads only `context.catalog.apiary.colony` (`:28`) and copies `rules.nectar_season_start_day` / `nectar_season_end_day` into `startDay`/`endDay` (`:69-70`). The catalog values are `60` and `240` (`src/farmbench/catalog/data/apiary/apiary.json:14-15`). There is no loop over `state.fields`, no `field.cropStand`, no `stageForGdd`, and no GDD projection anywhere in the function.
- **The persona's timing decision is impossible.** Because the only offer is `[60, 240]` with a fee that does not vary by crop or bloom date, an agent cannot "accept rentals timed to crop bloom" — it can only accept or decline one fixed window. `inspect_contracts` (`registry-apiary-contracts.ts:88-94`) merely echoes accepted contracts.
- **`yearIndex` selection is date-brittle.** The target year is `state.clock.day < nectar_season_start_day ? currentYear : currentYear + 1` (`:35-38`), then bumped again if any contract exists for that year (`:39-43`). A contract already accepted for the current year pushes the next offer to `currentYear + 1`, and if that is also occupied the function returns `undefined` (`:43`) — the agent sees an empty `offers` list with no explanation beyond the catalog-availability reason.
- **Wrapped-window handling is inconsistent.** `nextPollinationOffer` refuses offers when `start_day > end_day` (`registry-apiary-contracts.ts:29-34`), while `createApiarySystem` computes `nectarSeasonDays` with wraparound (`src/farmbench/engine/bees.ts:599-603`) but evaluates `inNectarSeason` with a plain `day >= start && day <= end` (`:625-627`) that would be permanently false for a wrapped window. Harmless for the shipped `[60,240]` catalog, but a latent trap for any calendar change.
- **No economic signal in the offer.** `feeCentsPerHive` is the catalog `pollination_fee_cents_per_colony` (5000 cents) times the bid factor (`:71-74`); the catalog marks its provenance `"estimate", "confidence": "low"` (`apiary.json:9,32`). Nothing in the offer predicts yield response or settlement outcome.

## How to fix

- Derive offers from crop phenology: for each pollination-sensitive `cropStand`, project its `flowering` interval from `gddAccrued`/`gddTarget` and `stageForGdd` (`phenology.ts:211-225`), and emit one offer per overlapping window with `startDay`/`endDay` around that interval. Keep the nectar season only as a fallback/marker.
- Publish `targetCropId`, `fieldId`, `expectedFloweringWindow`, and `settlementRisk` on `PollinationOffer` so the agent can choose between offers rather than accept a single fixed window.
- Make `yearIndex` selection explicit and idempotent (return a `reason` when no offer exists), and unify wrapped-window handling between `nextPollinationOffer` and `createApiarySystem#inNectarSeason`.
- Re-derive the fee from a calibrated pollination value with provenance, not a low-confidence flat estimate. [[lat.md/validity-evidence#Coverage and methodology]]

## Evidence

Source-verified: `registry-apiary-contracts.ts:14-21,24-77,88-120`; `apiary.json:9,14-15,32`; `bees.ts:599-603,625-627`; `phenology.ts:211-225`.
