# Stage 7 — Probe

Question: run a reserve-met and a reserve-failed auction under `--seed 1`; compare cash and herd.

## What works

- **source-verified** A reserve-met auction: herd head reduced by `headCount`, book value removed, cash increased by `netCents`, and a sale movement appended. A reserve-failed auction: `AUCTION_UNSOLD`, unchanged herd and cash.
- **source-verified** Whether the seeded ladder meets the 85% reserve is deterministic for a given day/phase/herd: bids are `base × (1 + (draw-0.5) × spread)` with spread about 0.16, so the high bid is roughly `base × (1+0.08)` and the reserve is `0.85 × base`; the reserve is met in most draws, and a draw near 0 can fail.
- **source-verified** The two outcomes are therefore reachable in one season by choosing different herds/days.

## What is missing

- **source-verified** No runtime probe was executed here; the comparison is derived from the code.
- **source-verified** There is no way for the agent to influence the draw or the reserve (caller reserve is ignored), so the reserve-met/failed outcome is not a decision the agent controls except by welfare grade and transport condition.

Fix: let the agent choose a reserve within a published band (or accept a floor option), so the auction outcome is a decision rather than a seed.
