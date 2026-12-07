# Stage 7 — Profit

Does a fixed-seed 365-day year reward guarding and hygiene and punish exposure through losses, or is it cosmetic?

## What works

- **Exposure costs real head and NAV.** Kills decrement head and create death movements; injuries cut health; both reduce herd value and future production. With a fixed seed, an unguarded herd draws the same seeded events as a guarded one, but the guarded one has a lower probability, so differences come from controls, guardians, bedding and carcasses.
- **Guarding is priced.** Controls cost 8k–35k cents; hygiene rounds cost cash; guardian dogs cost a catalog animal. So the profit question is a real cost/benefit, not a free switch.
- **Disease introduction is coupled to hygiene,** so dirty barns cost twice (predation attractant and infection pressure).

## What is broken or missing for an AI agent

- **The event cap and one-head-per-event rule blunt the punishment** for large herds (stage 5), so a big operation is under-penalised and the marginal value of controls looks smaller than it is.
- **No attributed loss readout** makes the cost/benefit hard to evaluate in-run (stage 6); the agent must infer it from head deltas.
- **Two disjoint predation models** mean money spent on seam controls does not reduce `fox_raid` risk (stage 3), so a rational agent can pay twice or be surprised.

## Conclusion

The loop is live and the profit gradient points the right way (guard + hygiene lowers losses). Recommended check: `--seed 1`, 365 days, compare (a) no predation seam, (b) seam registered with no controls, (c) seam with controls + weekly hygiene, measuring head lost, NAV and cash. Expect (c) > (b) > (a) on NAV, with the gap damped by the 24-event cap.

## Key references

- `lat.md/livestock.md`, `lat.md/finance.md`
- `src/farmbench/engine/predation.ts#predationRisk`, `#advancePredationNight`
- `src/farmbench/engine/livestock-tick.ts` (`predationIntroductionMultiplier`)
