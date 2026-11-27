# Stage 5 — Pricing, rate curves and reputation

**Verdict: partially functional.** Fee, accuracy, bias and brief-quality arithmetic are fixed in the engine and cannot be caller-controlled. However, for the nutritionist the resulting `confidence` is inert — no consumer reads it — and brief quality never lifts accuracy above the published 0.82.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| 12000¢ fixed by `SPECIALISTS`, charged once | `src/farmbench/engine/consultation.ts:33-40`, `:238`, `:246-262` | source-verified | Effective / Settled | Pass |
| Reliability 0.82 / bias 0.10 engine-side, not caller-controlled | `consultation.ts:36-39`, `:299` (`SPECIALISTS[request.specialistId]`), `:307-315` | source-verified | Effective | Pass (parameter fixed), Fail (effect inert) |
| `briefQuality = clamp(0.6 + len/200, 0.5, 1)` | `consultation.ts:232` (`Math.min(1, Math.max(0.5, 0.6 + trimmed.length/200))`) | source-verified | Effective | Pass |
| `briefQuality` bounds reply improvement | `consultation.ts:307` (`skill = specialist.accuracy * request.briefQuality`), `:308-315` | source-verified | Effective | Partial — `skill ≤ 0.82`; longer briefs never exceed published accuracy |
| Conflict flag persisted and read | `consultation.ts:244` (write), `:320` (read), `tools/registry/consultation.ts:79` (status) | source-verified | Observable | Pass |
| No brief/argument mints cash or inflates accuracy | No cost/accuracy arg read in handler (`tools/registry/consultation.ts:31-45`); record cost from catalog (`consultation.ts:238`); confidence clamp (`consultation.ts:308-315`) | source-verified | Effective | Pass |
| Reputation / standing priced by consult | No `adjustReputation` call in `consultation.ts`; `COUNTERPARTY` has no nutritionist (`src/farmbench/engine/reputation.ts:18-28`) | source-verified | Effective | Fail (NUT-004) |

## Full trace

- **Public tool / action + exact schema.** `manage_consultation` `action:'request'` admitting `brief` (and alias `question`), plus `status`. Generated closed schema from `tools/registry.ts:243-256,392-413`; `input-schema-fallbacks.json` per-tool keys. No `accuracy`, `bias`, `costCents` or `reliability` argument exists.
- **Registration / availability predicate.** Single M/A/E entry (`tools/registry/consultation.ts:17-24`), no state gate (`tools/registry.ts:498-517`); cash gate is engine-side (`consultation.ts:224-226`).
- **Handler.** `requestConsultation(state, specialistId, topic, brief, state.clock)` (`tools/registry/consultation.ts:39-45`); status returns `conflictOfInterest` and `confidence` (`:70-80`).
- **Engine mutation.** Fee posted once (`:246-262`); `briefQuality` stored (`:232,243`); `conflictOfInterest` copied from catalog (`:244`). Night resolver recomputes `confidence = clamp(accuracy*briefQuality - bias + (draw-0.5)*0.2, 0.3, 1)` (`:307-315`) and then overrides `suggestion` to `seek_second_opinion` for conflicted specialists (`:319-322`).
- **Scheduler / Night caller.** `finance-system.ts:139`; always-on finance system (`systems.ts:136-154,206-215`) in `runTick` (`tick.ts:80-105`).
- **Persisted state + invariants.** `assertConsultationState` checks `costCents >= 0` and `confidence ∈ [0,1]` (`invariants-extra.ts:1026,1031-1032`) but does **not** check `costCents === SPECIALISTS[id].costCents`, `briefQuality` range, or `conflictOfInterest === SPECIALISTS[id].conflict` (NUT-007).
- **Observation / alert.** Status tool discloses `conflictOfInterest`, `confidence`, `suggestion` (`tools/registry/consultation.ts:70-80`); `buildObservation` does not (stage 11).
- **Ledger / NAV settlement.** `professional_fees` debit 12000¢, `cash` credit 12000¢ (`consultation.ts:246-262`); cash is a NAV asset (`scoring.ts:508`).
- **Exact source symbols / evidence class.** All `source-verified`. Published fee/band claim is `committed-artifact` (`lat.md/information-programs.md:55`).
- **Runtime status.** Not re-probed; arithmetic is source-derived, not observed.

## Gap

- NUT-003 (High): confidence and `briefQuality` never affect a nutritionist decision. `skill = accuracy × briefQuality ≤ 0.82`, and `conflict:true` forces the suggestion regardless of confidence, so the 0.82/0.10 model has no economic or production consequence.
- NUT-004 (High): no counterparty standing is read or written by the consultation.
