# Stage 11 — Death, disposal and disease failure

**Verdict: Mostly functional.** Death removes head/value and sale eligibility; disposal is priced; copper mortality applies once at the dose path. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Copper mortality up to 20% applied at dose | `src/farmbench/engine/livestock-nutrition.ts:546-573`, `:681-727` | source-verified |
| Dead stock sale code | `src/farmbench/engine/livestock-cohorts.ts:74-79`, `:1525-1537` | source-verified |
| Disposal methods with real cost | `src/farmbench/engine/predation.ts:130-159`, `:519-551` | source-verified |
| Predation deaths append death movement and reduce head | `predation.ts:595-715` | source-verified |
| Invariants reject dead/duplicated stock | `src/farmbench/engine/state/invariants.ts:104` | source-verified |

## Full trace

- **Public tool / exact schema.** `manage_predation action=dispose`, `husbandry_task action=dispose`; sale attempts carry animal scope.
- **Registration / availability.** Provider-visible predation/care tools.
- **Handler / engine mutation.** `applyCopperPoisoning` reduces `head` and `valueCents` proportionally and stamps withdrawal; `advancePredationNight` appends a death movement and reduces head; `chooseDisposalMethod` posts a real fee.
- **Scheduler/Night caller.** Night predation/disease ticks; copper dose path is tool-triggered but its effects persist into Night.
- **Persisted state + invariants.** Death movement ledger, `status:'dead'` individuals, disposal care stamps; `DEADSTOCK_NOT_SALEABLE` at the gate.
- **Observation / alert.** `predationAlerts` and notices disclose kills/injuries with a next tool.
- **Ledger / NAV settlement.** Disposal fee posted; mortality write-down reduces herd NAV.
- **Exact source symbols.** `applyCopperPoisoning` `livestock-nutrition.ts:681`; `saleGateForHerd` `livestock-cohorts.ts:1493`; `chooseDisposalMethod` `predation.ts:519`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Toxic/withdrawn animal cannot be rerouted through another outlet: all outlets call the same gate (stage 9).
- Copper event applies mortality, vet fee and withdrawal exactly once per dose assessment (the apply function is idempotent per call, not per night) — pass at source; runtime idempotency not re-probed.
- Normal lifespan 2190 days is the curve value (`livestock-growth.ts:97`); no automatic forced cull at 2190 for sheep in `cullClassForHerd` — SH-08 (Medium), the lifespan is advisory for culling.
