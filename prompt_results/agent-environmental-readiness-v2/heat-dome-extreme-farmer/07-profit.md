# Stage 7 - Profit

## Assessment

- A realized dome is economically large: +5 to +9 C on tMax for six days plus
  flowering quality loss, kill gates, faster drying, and (for `heat_wave`, not
  `heat_dome`) aid eligibility. All of that settles through the ordinary
  ledger/NAV paths (stage 6, source-verified).
- The agent's edge would be staging sensitive stages around the dome and
  keeping the compound multiplier honest. Today that edge is thin:
  - the realized annual probability is below the published 1-in-6 (stage 2),
    and firing on a fixed seed is unproven (H1 residual);
  - the seven-day forecast is built from `dailyWeather` or regime-aware field
    weather but never from the event records, so it cannot show the dome's
    uplift, and only today's streak is published (`get_extreme_outlook`);
  - the observation's `tMaxC` excludes an active dome's uplift (N2);
  - duplicate domes can distort the compound loss factor (N1, old L2);
  - the severity band is a fixed midpoint and the livestock band is unwired
    (N13, N15).
- No fixed-seed 365-day run was executed in this re-audit. The previous audit's
  committed-artifact note stands: the reference seeds are unprofitable
  (`docs/reference/scripted-year-baseline.json`).

## Assessment of the edge

The dome is now mechanically real end-to-end (catalog -> arm -> streak ->
event -> temperature uplift -> flowering quality -> yield), but it is still
rare, under-forecast and inconsistently observed. A persona that must "survive
and exploit the extreme" cannot yet price the extreme from the tools with
confidence. Making the realized rate match the published 1-in-6, exposing a
forward streak/heat outlook, and fixing duplicate-dome compounding would make
the decision meaningful.

## Verdict

**Profit not demonstrated; the dome's planning edge is still weak.** No
runtime probe was run.
