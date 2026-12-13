# Stage 5 - Outcome

Does a fixed-seed hot week show an incident, cash and owner-workload delta, and are forged
certification or PPE flags rejected?

## Public surface

- Cash: Night comp claims (`insurance`/cash), incident posts (`professional_fees`),
  `buy_ppe`, `train_worker`, `set_workers_comp`.
- Owner workload: `get_wellbeing_status` / `get_owner_status`
  (`src/farmbench/engine/wellbeing-system.ts#ownerStatusPayload`), advanced by
  `labor-system.ts#advanceOwnerWellbeingTick`.
- Forged flags: `buy_ppe`, `train_worker`, `manage_workforce`, spray activation.

## What the design docs promise

`lat.md/community-welfare.md#Owner work capacity`: owner hours and fatigue constrain work;
hired workers follow a whole-day fatigue cycle and recover at Night. `lat.md/environmental-
systems.md#Worker safety`: heat, PPE, fatigue and certification price the hazard, and
incidents cost cash.

## Source trace

- A Night injury creates a comp claim priced by `workersCompClaimCents(severity, dailyWage,
  daysLost)` and charged to `insurance` against cash (covered) or more (uncovered); a notice is
  filed. The worker carries `injury.daysRemaining` and is unavailable while injured
  (`workerAvailable`).
- `recordSafetyIncident` posts 5,000 cents with AP deferral.
- Owner wellbeing advances from hours worked and distress only; `advanceOwnerWellbeing`
  has no heat, PPE or injury term.
- Forged flags: `buy_ppe` only adds stock (`buyPPE`); certifications are read from
  `worker.certifications` written by the seeded exam; `set_workers_comp` sets coverage, not
  protection; the spray gate reads the worker's stored certs.

## What works

- Injuries have real cash consequences (comp premiums/claims) and remove a worker from work.
- PPE and certifications cannot be forged through tool arguments - they are state-derived.
- Purchases and exams are real costs.

## What is broken or missing for an AI agent

1. **A hot week is unlikely to show any incident (Medium).** From the source constants a hot
   week multiplies a 0.0002-scale nightly rate; with a small crew the chance of an incident is
   well under one percent, so a fixed-seed hot week is not expected to show an incident or a
   cash delta. The heat lens is live but not observable at the published rates.
2. **No owner-workload delta from heat (Medium).** Owner wellbeing has no heat, PPE or injury
   term; a hot week changes owner fatigue only through hours worked. The owner is also exempt
   from certification gates and is only fatigue-gated at 90.
3. **No way to see the delta in the safety status (Medium).** Even when an injury occurs, its
   cash and count appear in the labour-management snapshot and notices, not in
   `get_safety_status` (stage 1).

## How to fix

- Calibrate the heat term so a hot week is observable (heat-specific rate or a larger slope),
  and add a heat alert with mitigation.
- Add a heat exposure term to owner wellbeing and apply PPE there.
- Surface worker injuries and comp cash in `get_safety_status`.
