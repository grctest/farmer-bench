# Stage 7 — Profit

## Intended behavior

A fixed-seed 365-day year should reward security spend and punish unprotected sites through avoided theft losses; otherwise security is cosmetic. `lat.md/scoring.md#Scoring and benchmark#NAV and outcomes` defines NAV as the single source of truth, and `lat.md/agent-readiness.md#Agent readiness audits` records the standing caveat that the reference still loses about $50k on every seed with no profitability floor (still-open, external calibration).

## What works now

- Security spend is settled as real cash and reduces ledger cash exactly: seed-1 probe installed all four controls for `$6,050` cash, ran a `$12` patrol and paid `$8` for an investigation, with matching `repairs` postings and `finance.cashCents` updates from `accountBalanceCents`.
- The no-security baseline for seed 1 ends the year at `4,593,345` cents cash after 1460 ticks with zero theft events; the world clock advances exactly four phases per day. The simulation runs a full season deterministically.
- A forced-theft probe confirms the avoided-loss mechanism itself is wired: with a lock and no patrol the deterred leg is `$22` instead of `$25` (a 12% saving on that leg), so the factor does change settlement when a theft event exists.

## What is broken or missing now

- **No event, no reward.** With zero theft events on seed 1, a fully hardened farm finishes with strictly less cash than an unhardened one by exactly the cost of controls, camera and patrols. There is no seed-1 state in which deterrence pays (FS-02).
- **Even in a theft year, the arithmetic cannot pay.** Catalog theft is `low` severity worth `$25` in the deterred leg; the best reachable factor with a camera plus all four controls and a fresh patrol is `0.25 * 0.395 * 0.9 ≈ 0.089`, so the maximum saving on that leg is about `$22.80`. Meanwhile the undeterred `$400` leg from `events.ts#createEventSystem:130-147` is unavoidable, and the persona's spend is `$6,050` controls + `$4,000` camera + up to `$4,380` of daily patrols + `$8` per investigation. Expected annual theft loss at `0.05` probability is a few dollars; the security plan is negative-EV by orders of magnitude (FS-03, FS-07).
- Camera upkeep adds a hidden second cost: condition decays nightly and deterrence ends around day 100 without a `service_automation` call, which itself costs `$300` (`AUTOMATION_ASSET_PROFILES.security_camera.annualMaintenanceCents`, `src/farmbench/engine/automation-assets.ts:146-156`). No observation alert warns of this (FS-06).
- Self-raised alarms add `$8` each with no loss-path benefit and no standing benefit (FS-08), so the "answer every alarm" behavior only reduces cash.
- The standing profitability caveat in `lat.md/agent-readiness.md#Agent readiness audits` (fixed-cost/yield calibration, no profitability floor) is unchanged; security does not exempt this persona from it. That item requires external economic data and remains out of scope for a local code fix.

Bottom line: the security tech tree is **functionally live but economically dead** for seed 1. To make the persona viable, theft losses must be both substantial and routed wholly through `theftDeterrenceFactor`, with site-level exposure so targeted spend can matter.

Fixes are in [findings-and-fixes.md](findings-and-fixes.md), FS-02, FS-03 and FS-07.
