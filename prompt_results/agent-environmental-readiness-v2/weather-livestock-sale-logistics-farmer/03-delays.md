# Stage 3 - Delays

## What works (source-verified)

- A missed pickup is rescheduled to `dueOrdinal + 3` days, keeping the product and amount (reduced), and the notice names the reason. The reschedule rolls across the year boundary correctly by converting through absolute ordinals (`dueYearIndex`/`dueDay` recomputed from the ordinal).
- The processor slot ledger (`processorSlotLedgerKey`) and daily capacity prevent double-booking the same pickup.
- Scheduled items are validated by invariants (no past due days).

## Gaps for an agent

- **No pre-emptive reschedule or cancel**: the only way to move a pickup is to miss it; the agent cannot voluntarily shift a booked pickup away from a forecast storm (Medium - the prompt's caveat).
- The three-day delay is fixed and not weather-dependent (a two-day storm does not extend it) (Low).

## Fix

Add `manage_harvest`/`markets` actions to reschedule or cancel a processing pickup (with a standing or fee consequence) so the agent can act on the forecast instead of gambling on the draw.
