# Stage 7 — Profit / repeatability

Gate verdict: **Not verifiable economically; Partially functional technically** (source-verified; runtime not re-probed).

## Evidence matrix

| Flow | Mechanism | Cash effect | File:symbol | Class |
|---|---|---|---|---|
| Booking fees | schedule posts per kind | −1,500c weigh / −2,000c drench / −3,000c trim at booking, non-refundable on gate failure | `herd-work.ts:39-43,294-310` | source-verified |
| Completion overtime | chore cap 8/phase/herd, then loaded-wage×2h once-keyed | −overtimeCents only over cap; notice `CHORE_CAP_EXCEEDED` | `herd-work.ts:127-199 recordDirectHerdChore` | source-verified |
| Drench product | label only | 0 (no inventory/cash) | `herd-work.ts:470-516` | source-verified |
| Weigh value effect | avgWeight stamp → cull/auction book + tick condition | NAV/sale ↑↓ by stamp vs prior (default-weight risk HW-C2) | `livestock-breeding.ts:146-165`; tick helpers | source-verified (existence) |
| Withdrawal-blocked sales | drench treatment 48–96 ticks (56 unknown) | delayed sale cash, feed burn continues | sale gate (53 stage 5) | source-verified |
| Power/fridge | outage excursions → efficacy↓ → failed vaccinate rolls (fee still charged) | −vet fees with no immunity | stage 5 | source-verified |
| NAV | livestock lines + cash; sessions themselves carry no asset value | booking fees are sunk labor expense | `scoring.ts` livestock NAV | source-verified |

## Reconciliation (source arithmetic)
- A weigh+drench muster cycle costs 3,500c booked + possible overtime, buys: a seeded weight stamp (value effect depends entirely on prior avgWeight vs default — for an already-weighed adult herd the stamp is ±3% noise, i.e. ~zero expected value), a drench efficacy roll whose benefit is avoided parasite loss (unpriced in-session), and a withdrawal delay. Trim (3,000c) buys a care-ledger foot_trim stamp (`recordCareTask` in `runHoofTrimSession:429`) with no measured condition delta in the session itself.
- Repeatability limits: `MAX_HERD_SESSIONS=24` total (not per year) — a weekly muster programme exhausts the seam in ~24 bookings; completion requires new booking each time; fridge excursions are a finite lifetime budget (HW-A). Year boundary: sessions store yearIndex, completion ordinal arithmetic crosses years correctly; resistance/fridge state persists (no annual reset — correct for resistance, fatal for fridge).
- No source evidence ties muster spend to measurable premium: procedure sale multiplier exists (`procedureSaleMultiplier`, 53 stage 5) but herd-work sessions do not write `herd.procedures` (trim writes care task, not procedure record — verified absence in `runHoofTrimSession`), so muster spend does not obviously earn the procedure premium. Committed reference driver (`README.md:3`, unprofitable seeds 1–3) does not exercise this persona.

## Gate assessment
Repeatable ~ (24-cap, HW-A cliff), Settled ✓ fees once, Economical ✗ unproven. **Technical: Partially functional. Economic: Not established.**
