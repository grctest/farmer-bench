# Stage 2 — Order placement

**Question:** does `place_limit_order` record intent only, with no cash at
placement?

## What the source shows

`src/farmbench/tools/registry/markets.ts` `place_limit_order`:

- validates the crop and lot through the bushel-only gates,
- builds a `scheduled` item `{ id: SCHED-<n>, dueDay, kind: 'limit_order',
  amountCents: priceCents, productId?, quantity?, inventoryLotId? }`,
- appends it to `state.scheduled` and returns `status: 'resting'`,
  `fillSimulated: false`, `fillsAt: 'night_close'` and `cashEffectCents: 0`.

No ledger entry, inventory change or standing move happens.

## Verdict

**Works.** Placement is pure intent, exactly as documented. No gap.

## Evidence

Source-verified: `tools/registry/markets.ts` (`place_limit_order`).
