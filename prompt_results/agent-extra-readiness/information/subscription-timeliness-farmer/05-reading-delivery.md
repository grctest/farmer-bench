# Stage 5 — Reading delivery

The subscribed reading's value changes, not only its metadata. **Works.** [source-verified] [runtime-probed]

- `adviceObservation` receives the fidelity-scaled noise (`info-advice.ts:465-487`), so `read.value` and `data.observation.value` move with subscription fidelity; the delayed signal re-grounds on truth at `dueAt` and stores the sanitized observation (`src/farmbench/engine/market-advice.ts:332-358`).
- Probe chain for `market_news`/`market_analyst`: fidelity multiplier includes 0.65 subscription factor, while lag 1→0 and fee 50,000→0 (stages 3/4/6 probes). [runtime-probed]
- Note: the immediate observation is explicitly `decisionUsable: false`; only the due-day signal can move a sale (`info-advice.ts:595-599`). This is a deliberate state contract, not a cosmetic seam.
