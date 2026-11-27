# Paid consultation farmer — audit index

**Verdict: FUNCTIONAL — fee, latency, scope, closed vocabulary and caps all hold in source; the residual gap is observation of non-agronomist replies.**

Lens: consultation fee, delivery latency, confidence scope and per-specialist cap all hold. Persona: an AI agent playing a fixed-seed (`--seed 1`) season, requesting each specialist, checking the fee debit, reply timing, scoped confidence and the cap. **Method: source-verified only** — no runtime probe was run (`bun` unavailable).

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [01-orientation.md](01-orientation.md) | Specialists/fees/scopes surfaced |
| 2 Tool exposure | [02-tool-exposure.md](02-tool-exposure.md) | Registered and routed |
| 3 Fee debit | [03-fee-debit.md](03-fee-debit.md) | Real ledger posting |
| 4 Latency | [04-latency.md](04-latency.md) | Night-gated on arrival day |
| 5 Confidence scope | [05-confidence-scope.md](05-confidence-scope.md) | Topic-scoped, rejected otherwise |
| 6 Suggestion vocabulary | [06-suggestion-vocabulary.md](06-suggestion-vocabulary.md) | Closed set, no truth |
| 7 Per-specialist cap | [07-per-specialist-cap.md](07-per-specialist-cap.md) | 6/year + 24 total enforced |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | A/B not executed |
| Fixes | [findings-and-fixes.md](findings-and-fixes.md) | 0 High, 1 Medium, 2 Low |

**Design anchor read:** `README.md`, `lat.md/information-programs.md#Professional consultations` (non-test docs only).

**Headline:** this is the strongest of the eight lenses. `requestConsultation` debits the fee, stamps an arrival date through `addInfoDays`, and is refused outside the specialist's single published topic; `advanceConsultationNight` resolves only on or after that date on an isolated `consult.reliability` stream and returns a bounded suggestion from a closed vocabulary. The cap is enforced at booking time in both dimensions.
