# Stage 5 — Transport welfare

`transportWelfare` changes the payout and records violations, but its mortality figure never reaches herd state.

**Works `[SV]`.** `transportWelfare` (`engine/livestock-welfare.ts:320-365`) derives `transportScore` from condition and journey hours, then returns a `payoutMultiplier` that folds in shrink and mortality risk plus `violation` and `welfareDelta`. `sellLivestock` applies it at `registry-livestock.ts:2323-2337` and records a welfare violation via `recordWelfareViolation` at `:2341-2343`. `cull_livestock` applies the same multiplier at `animal-care.ts:908-947`. Caller transport labels are validated at `:2295-2321`.

**Broken `[RP]`.** With seed 1, a `sellLivestock` call with `transport:'poor', transportHours:30` reported `transportMortalityHead: 1` and `welfareViolation:true`, but herd head went from 60 to 55 (exactly the 5 sold head), not 54. The number is only echoed in `data` at `registry-livestock.ts:2421` (and `animal-care.ts:1002`); no death movement or disposal task is written. Contrast `engine/livestock-processing.ts:864`, which does apply `transport.mortalityHead` to processed head — the live-head sale path does not.

**Fix.** Deduct `transport.mortalityHead` from the sold herd in the same state write, append a `death` movement and route it to the disposal seam, and report `netHeadRemoved = head + mortalityHead` so cash and herd state reconcile.
