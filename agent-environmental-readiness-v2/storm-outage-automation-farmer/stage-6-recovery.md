# Stage 6 — Recovery

Question: does power restore and automation resume after the outage ends, with fuel accounted?

## Design intent

`lat.md/land-water.md#Farm utilities`: outage lasts a bounded number of nights and stops automation until supply returns.

## What works

- `src/farmbench/engine/power-system.ts#advancePowerNight:202-210` sets `gridUp = remaining === 0`, clears `cause` when the outage ends (`withoutCause` at `:181`, `:203`), and keeps the fuel deduction and ledger posting from `:185-201`. Recovery is therefore mechanical, deterministic and cash-accounted.
- Automation resumes on the next Night because `runNightAutomations` re-evaluates `powerAvailable` each tick (`automation.ts:194`, `:289`, `:332`) — no latch or manual resume is required.
- `settlePowerExport` (`:358-439`) reconciles the meter after power returns with `lastExportYearIndex`/`lastExportDay` stamps, so generation credits are not double-settled.

## What is broken / missing

- No explicit **recovery notice/event** is emitted when the grid comes back; the agent sees the absence of an outage alert rather than a positive "power restored" signal, and no fuel-reconciliation summary (litres burned, cost, nights carried) is published.
- If the generator ran dry mid-outage, `advancePowerNight` continues the countdown and restores power at zero regardless — there is no "blackout until repaired/refuelled" persistence, so a fuel-less generator is indistinguishable from a carried one at recovery time.
- `advancePowerNight` shortens an existing outage when a new weaker storm reports fewer days (stage 2 finding), which can affect recovery timing.

## How to fix

- Emit a `POWER_RESTORED` notice with `litresBurned`, `costCents` and `nightsCarried` on the transition to `gridUp`.
- Keep the grid down while `generatorUsable` is false and fuel is needed for critical loads, or at least stamp `recoveryCause` so an agent can see an unserved outage.
- Take `Math.max` of overlapping outage lengths (stage 2 fix).
