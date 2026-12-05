# Stage 7 — Profit

Verdict: **Not verifiable** (source-only audit; no runtime probe, no seed run).
Technical support and economic viability are reported separately per prompt §6.

## Evidence matrix

| Comparison arm | Tool / schema | Handler / engine | Cash / ledger effect | NAV / head effect | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|
| Timely colostrum | `give_colostrum` | stage 2 | **zero** (CN-D); possible direct-chore overtime via phase cap | cover→1 removes ≤`share×0.02`/Night leg | `followups:855-909`; `livestock-tick-helpers.ts:307-311` | Economic leg unpriced |
| Missed colostrum | no action | Night legs | zero direct | leg applies while window open | `livestock-nutrition.ts:372-387` | Bounded harm |
| Poisoned (sheep on mineral-mix) | `action=minerals` / feed lot Night | stage 4 | handler: vet fee; Night feed path: **zero billed** | deaths ≤20%×sev, health −(6..28), 28d withdrawal blocks sale | `livestock-nutrition.ts:528-604`; `livestock-tick.ts:1878-1888` | Partial settlement |
| Unassisted dystocia | none (Night) | `dystociaAtCalving` | zero | calf lost on seeded draw <50% of assistedProbability; dam −10 | `livestock-husbandry.ts:665-677` | Reference arm |
| Assisted (jack/vet/section) | `action=assist_birth` | stage 5 | published fee, cash-checked | calf saved per method ladder; dam −3/−5/−8 | `registry-livestock-husbandry.ts:805-843` | Priced ✓ |

## Trace (source arithmetic only)

- Timely-vs-missed cash delta from colostrum alone is **0 cents in both arms**
  (CN-D): the only priced neonatal decisions are assist fees, mineral lot
  purchase (booked at buy time, consumption unposted — stage 3), and copper
  vet fees (handler arm only). A persona P&L therefore cannot show a
  colostrum return; survival enters only as head count, whose mortality-leg
  bound is `newbornShare×0.02` per Night (stage 6) — for a 40-head herd with
  4 newborns, share 0.1, the leg is 0.002/Night, i.e. <1 head over the window
  in expectation (arithmetic, not a probed outcome).
- Poisoned arm dwarfs the colostrum leg: severity-1 dose kills 20% of head
  and imposes 28-day sale withdrawal; vet fee `5000+750×head`. Agent error
  cost is real on the handler door, unbilled on the Night feed door (CN-G3a).
- Reference profitability cannot be borrowed: `README.md:3` publishes the
  scripted driver **unprofitable** on seeds 1–3; prompt §2 forbids assuming
  it proves this persona. No 365-day neonatal run was executed (HARD constraint).

## Separate results

- **Technical support:** Partially functional (stages 1–6).
- **Economic viability:** Not verifiable — core intervention unpriced (CN-D),
  mortality leg bounded and small, copper/assist arms priced asymmetrically.
  No profitability claim is made for seed 1 or any seed.
