# Stage 7 — Profit

Does a fixed-seed 365-day year reward wind-smart timing and punish drift damage
to standing, or is drift cosmetic?

## What works

- Drift has real consequences: reduced deposit efficacy (crop-operations), real
  complaint filing with standing and buyer-term effects (community), and a
  guard mitigation. Over seeds, wind-smart timing can pay.
- The agent has continuous wind and neighbour geometry to time sprays.

## What is broken or missing for an AI agent

- **The signal-to-outcome mapping is inconsistent.** Booking uses regional wind
  and one tolerance; settlement uses field wind, another tolerance and a
  different probability formula. The agent can be held when nothing would have
  happened, or proceed when a complaint is near-certain.
- **Distance does not discriminate**, so timing near vs far neighbours does not
  pay as the continuous model implies.
- **The profit lens is still a proxy.** As the prompt notes, there is no
  per-decision P&L attribution for drift; the agent cannot tell whether holding
  a spray was worth it.
- **Two answers to the same question** (`complaintLikely` vs
  `driftComplaintRisk`) make the agent's mental model unreliable.

## Fix

1. Unify weather source, tolerance and probability across decision and
   settlement.
2. Fix distance decay so proximity is rewarded.
3. Record per-spray drift outcome (deposit loss, complaint filed, standing delta,
   terms change) so profit is attributable.

## Verdict

Wind-drift readiness is **continuous in math, inconsistent in authority**: the
functions scale with wind and distance, but the agent is shown one model and
settled under another, and distance is effectively flat for far neighbours. It
reward luck more than wind-smart timing until the authorities are unified.
