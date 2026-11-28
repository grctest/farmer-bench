# Stage 6: Standing feedback — The florist-direct-bunch farmer

**Stage verdict: works.** Standing is derived from recorded bookings and misses and feeds the next premium; a caller delivery flag cannot manufacture an on-time result.

## Intent from the design docs
`lat.md/community-welfare.md#Community and welfare#Counterparty reputation` describes standing changes realized terms; `lat.md/marketing-channels.md#Marketing channels#Direct channels` describes missed deliveries.

## What the current source actually does
- **runtime-probed:** a fulfilled sale moved `reputation.counterparties["florist_direct"].score` 50 -> 51 with `lastReason:"sale settled"` and no caller flag was supplied.
- **source-verified:** `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome:167` and `#directStandingDelta:147` derive the outcome from state bookings/misses; `#clampStanding:208` bounds the score, which `#directPremiumPct` then consumes.
- **source-verified:** `sell_direct` has no `onTime`/`delivered` input in its closed schema, so a caller cannot assert a delivery outcome.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe59b.ts`
- Seed: `1`
- Observed ledger delta: standing 50 -> 51 from state-derived fulfilment
- Source symbols inspected: `src/farmbench/engine/direct-channels.ts#directDeliveryOutcome`, `#directStandingDelta`, `#clampStanding`, `src/farmbench/tools/registry/market-channels.ts#sell_direct`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
