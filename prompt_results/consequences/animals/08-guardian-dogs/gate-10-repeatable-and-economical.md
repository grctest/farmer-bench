# Gate 10 — Repeatable and economical

**Verdict: pass with caveats (source-verified).**

## Repeatability

- The working-dog cycle repeats: buy (cap 4) → register predation seam → walk (7-day chore) → yard repair/water → assign → protect → injury/death → dispose → replace. No harness fault was found on this path.
- Terminal state: a dog herd can die to zero head; the predation kill path clears the walk stamp; disposal clears the carcass clock; replacement is a paid purchase.
- Guard paths fail closed: cap `WORKING_DOG_LIMIT_EXCEEDED`, assignment `GUARDIAN_NOT_LIVE`/`GUARDIAN_UNHEALTHY`/`GUARDIAN_WALK_STALE`, yard chores `PRECONDITION_FAILED`, walk on empty herd `PRECONDITION_FAILED`.
- Records bounded: predation events 24, controls 8, assignment ids 4, incidents 8, movements 256.

## Economics (source-derived, not measured)

- No saleable output. Costs: purchase 40000c, feed 0.5 kg/head/day of `cattle-grain`, walk 800c/7d, yard repair 12000c, water 400c, controls 8000–35000c, disposal 400–1800c.
- Benefit is avoided predation loss on protected herds: each dog contributes up to `0.55` multiplicative risk reduction at full freshness/health/yard; risk is capped at `0.2`/night. Support cost is separate from viability; no profitability claim is made, and no seeded run was executed.
- Bite liability is capped per day, but the readout/poster mismatch (GD-02) means the projected figure is not a settlement guarantee.

## Multi-year memory

- Walk freshness decays to zero in 30 days, so a dog left unworked across a year boundary cannot retain deterrence; the assignment id persists but contributes zero. Health, yard, assignment and predation history persist across rollover (730-day horizon relevant for the 730-day control-efficacy floor).
- No silent year-boundary reset of dog health, care ages, walk stamps, yard, assignments, predation history, debt or liability was found.

Evidence class: source-verified; no runtime probe.
