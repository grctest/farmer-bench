# Stage 7 - Profit

## Assessment

- The logistics chain is live: a processor pickup really can miss under heavy
  rain or extreme heat, the item is delayed three days, and the cash eventually
  collected is smaller (stages 2-4, source-verified).
- **The score does not see the loss.** The sale books a receivable at full
  value, the miss only reduces the amount later collected, and no loss entry
  clears the difference; NAV prices receivables at par
  (`src/farmbench/engine/scoring.ts`, ~lines 811, 1050-1095). The miss therefore
  costs cash timing and processor reputation (capped at -6 per Night,
  `src/farmbench/engine/livestock.ts`, ~line 781), not NAV (SL-01, High).
- **The pickup channel is dominated.** Booking a pickup pays the same price as
  an immediate cash sale but delays proceeds and adds weather risk with no
  premium (SL-18, Medium), so an optimizing agent avoids the mechanic.
- **The counterfactual is a proxy.** The `weather-livestock-sale-logistics-farmer`
  lens is a one-day herd health/value patch whose committed result is identical
  to eleven other herd lenses (`docs/reference/scripted-year-baseline.json`,
  ~lines 835-843; SL-11, Medium).
- No fixed-seed 365-day run was executed in this audit. Reference seeds are
  unprofitable in the committed baseline
  (`docs/reference/scripted-year-baseline.json`) - **committed-artifact**.

## Assessment of the edge

The logistics mechanic exists but the profit edge is not yet real: the agent is
not punished in NAV for a missed pickup, is not rewarded for using the processor
channel, and cannot act on a forecast once a pickup is booked. Fixing SL-01
(loss posting), SL-02 (reschedule/cancel), SL-03 (honest horizon-limited
forecast) and SL-18 (processor premium) would make weather timing a genuine
skill instead of a seeded draw with cosmetic consequences.
