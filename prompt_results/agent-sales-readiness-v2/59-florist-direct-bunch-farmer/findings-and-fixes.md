# Findings and fixes - florist direct bunch

Severity: Critical / High / Medium / Low, with the four required defect classes labelled: advisory-only helper, notice-only tool, silent default, caller-supplied price. No runtime probe was executed; seed convention `--seed 1`.

## Medium

### F59-1 - Negative channel premium is silently clamped to zero [silent default]
- `src/farmbench/engine/direct-channels.ts#channelPremiumPct` (`:207-210`) calls `clampPct` (`:78-83`), which floors at 0.
- `src/farmbench/catalog/data/markets/markets.json:117-126` declares `flower_cull` with `price_premium_pct: -60`.
- Caller: `src/farmbench/tools/registry/market-channels.ts:1192-1196` (crop path) and `:1032-1035` (livestock path).
- Effect: cull bunches pay base price; only the `cull` grade haircut differentiates them.
- Fix: clamp signed (-100..200) in `channelPremiumPct`, or move the cull discount into a dedicated field.

### F59-2 - Florist channel shares the elevator buyer identity
- `markets.json:111` and `:127` set `buyer_contact_id: "elevator-staff"`; `src/farmbench/engine/buyer-standing.ts#buyerStandingKey` folds that contact into `COUNTERPARTY.elevator` (`getBuyerStanding` reads it at `:166`).
- Effect: florist deliveries move the elevator's standing; a florist miss discounts unrelated elevator sales.
- Fix: unique buyer contact per direct channel, or key standing by channel id.

## Low

### F59-3 - Bunching labour uses a hard-coded wage
- `direct-channels.ts#DIRECT_LABOUR_CENTS_PER_HOUR` (`:7`) is 1,800 c/h; the posting at `market-channels.ts:1280-1305` ignores the farm's actual worker wage.
- Fix: resolve the loaded wage from labour state with the literal as fallback.

### F59-4 - No delivery evidence still earns on-time standing
- `direct-channels.ts#directDeliveryOutcome` (`:162-191`) returns on-time when neither a miss marker nor a past-due booking exists; `directStandingDelta` then adds +2 per sale.
- Fix: return neutral (0 delta) without a recorded delivery obligation, or require a booking.

## Passing checks (no finding)

- Accepted-grade gate is state-derived; caller `grade` ignored (`market-channels.ts:667-796`, `:924-932`).
- Unit gates reject wrong-unit lots and ornamental bunches in non-flower channels (`:630-666`).
- Daily capacity is enforced with an explicit `CAPACITY_EXCEEDED` (`:946-960`).
- Labour posts as a real cash debit with a cash check (`:981-992`, `:1245-1305`).
- Standing update is persisted and read back by `getBuyerStanding` (`:1092-1120`; `buyer-standing.ts:166`).
- `settledLotPriceCents` caps the channel price by the engine quote and grade (`market-channels.ts:1204-1241`).
- Caller price aliases are ignored and echoed (`:924-932`, `:1370`).
- `florist_direct` and `flower_cull` are real catalog channels routed by `sell_direct` (`markets.json:101-126`; `market-channels.ts#marketChannelsToolEntries`).
