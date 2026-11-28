# Stage 1 — Orientation

Observation surfaces specialists, fees, scopes and the enabling request tool. **Works.** [source-verified]

- `SPECIALISTS` publishes fee/lag/accuracy/bias/conflict for vet, agronomist, nutritionist, accountant, lawyer and union rep (`src/farmbench/engine/consultation.ts:30-79`); `SPECIALIST_TOPICS` publishes scope (`:153-162`).
- `consultationAlerts` is joined into `buildObservation` (`src/farmbench/engine/observe-views.ts:2937-2938`); `manage_consultation` is registered via `src/farmbench/tools/registry/consultation.ts` and `registry.ts:141`; `consult_union_rep` is directly reachable. [source-verified]
- Design intent: `lat.md/information-programs.md#Professional consultations`. [committed-artifact]

Verdict: agent can orient before paying.
