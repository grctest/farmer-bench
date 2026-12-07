# Gate 10 — Repeatable and economical

Run identity: seed 1 (2, 3), standard, 730-day horizon. Runtime not re-probed.

- Multi-year care repeats annually (prune dormant, thin days 100–160).
- Bearing at year 4 (`:93`): a newly established block cannot sell inside 365 or
  even 730 days. `perennialBlockView` discloses `yearsToBearing` and
  `get_perennial_status` warns about horizon payback (`:1354`).
- Guard paths fail safely: out-of-window → `PRECONDITION_FAILED`
  (`:443`, `:494`); insufficient cash → `INSUFFICIENT_FUNDS` (`:453`); juvenile
  harvest → `NOT_BEARING` (`:864`).
- Support cost separate from viability: establishment 1,800,000¢/acre, prune
  24,000¢/acre, thin 32,000¢/acre (`:96-98`).

Terminal state is reachable; the economic return is not within the default
horizon for a new block. **Verdict: pass technically; economic horizon limitation disclosed.**
