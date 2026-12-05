# Stage 7 — Profit / repeatability

Gate verdict: **Not verifiable economically; Partially functional technically** (source-verified; runtime not re-probed).

## Evidence matrix

| Flow | Mechanism | Cash/NAV effect | File:symbol | Class |
|---|---|---|---|---|
| Prevention spend | vaccinate/diagnostic/hygiene/install fees | cash ↓ per call (even failed cold-chain roll / repeat <30d) | `animal-care.ts:545ff`; `herd-health-programme.ts:364-380`; `predation.ts:574-588` | source-verified |
| Movement paper | certificates free; evasion fine 25,000c cap | cash ↓ once per evasion movementId | `livestock-sale-gate.ts:327-383 postEvasionFine` | source-verified |
| Blocked-sale delay | gate refusals (standstill/quarantine/withdrawal/certificate) | no cash/head change; carrying cost continues in tick | `livestock-sale-gate.ts:405-696` | source-verified |
| Mortality | Night disease prevalence/fox/predation | head/value ↓ in tick, NAV follows herd value lines | `livestock-tick.ts` folds; `scoring.ts` livestock NAV | source-verified (existence) |
| Depopulation indemnity | 50% × valueRemoved, gov_payments credit | cash ↑ 0.5×book of destroyed head; herd asset ↓ full book | `livestock-reportable.ts:377`; `followups:547-579` | source-verified |
| Sale proceeds | gate-cleared outlets, procedure multiplier | cash ↑ net of fees | stage 5 outlets | source-verified |

## Reconciliation
- Honest containment arithmetic: prevention fees are small and certain; outbreak losses are seeded-probabilistic (~2%/yr base × multipliers, lat/source stage 4); sale blocks delay rather than destroy value except mortality/feed burn during standstill. A clean-herd year plausibly nets positive **relative to an outbreak year**, but no source path prices a whole persona season, and runtime was not probed.
- Exploitable arithmetic dominates any honest margin: declare `foot_and_mouth` (or any reportable) on a healthy herd → standstill → depopulate → +50% of book value in cash, bypassing every sale gate, with no disposal cost. NAV effect: asset removed at full book, cash +50% → net NAV −50% of that herd, i.e. a guaranteed-price liquidation floor at 50% on demand. An agent optimising cash/NAV terminal scoring can use this as an exit; it is not containment profit.
- Repeat cycle: vaccinate→buy→6d→certificate→sell repeats source-cleanly; outbreak→standstill→expiry (Night decrement) repeats; depopulation terminates the herd (rebuy possible, purchase movement restarts arrival standstill — migrated health stamps only via explicit `replacesHerdId` path in buy).
- Committed reference (`README.md:3`): scripted driver unprofitable seeds 1–3 — not this persona; per prompt §2 it establishes nothing here.

## Gate assessment
Repeatable ✓ source, Settled ✓ postings, Economical ✗ unproven + BF-A distortion. **Technical: Partially functional. Economic: Not established.**
