# Stage 12 — Profit, invariants and repeatability (`apple`)

**Stage verdict: Partially functional.** State persistence and invariants are wired; profitability and a second-year loop are not verifiable from source alone.

## Evidence matrix

| Claim | Class | Source symbol / location | Result |
|---|---|---|---|
| Establishment, prune/thin, NAV and removal reconcile once | S | `src/farmbench/engine/perennial-blocks.ts:239–271`, `:376–396`, `:600–633` | pass |
| No apple sale can occur in a 365-day run | S (arithmetic) | `harvestBlock:449–450`; bearing age 4; `core/calendar.ts#DAYS_PER_CROP_YEAR` | pass — impossibility |
| Gross realizable value per acre cannot repay establishment even at bearing | S (arithmetic) | 20,000 lb × 45¢ = 900,000¢/ac vs 1,800,000¢/ac; max factor 1.15 × 1.2 = 1.38 → 1,242,000¢ | pass — no in-scenario profit claim |
| Second-year age/history/structure persistence | S | blocks live on `state.fields` (`field-state.ts:218`); `runTick` preserves fields and checks invariants (`tick.ts#runTick`); `runScriptedFarmYears` supports >1 year | partially wired, scripted driver has no perennial calls |
| `assertStateInvariants` after each tick | S | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `tick.ts#runTick` | pass |
| Scoring includes block structure | S | `src/farmbench/engine/scoring.ts#computeNav:640–699` structures bucket | pass |
| Fixed-seed terminal state reachable without harness faults | — | no dispatcher probe authorized; no committed apple reference run | not re-probed |
| Sale revenue settles | S | stage 8 P-01 | fail |

## Full trace

- **Tool/action** — the only actions a 365-day apple agent can use are establish, prune, thin, record (advisory), status/profile reads and remove; harvest always returns `NOT_BEARING`.
- **Registration/availability** — all tools reachable in M/A/E; no hidden certification or cash gate beyond the engine checks.
- **Handler** — state returned immutably; dispatcher idempotency (`invokeTool:805–874`) prevents replay of an identical call.
- **Engine mutation** — ledger postings are balanced and cash is always recomputed from the ledger, so repeated calls cannot compound cash; salvage is a single posting.
- **Scheduler/Night** — `structuresWearNight` changes block NAV basis over time; no perennial Night pass otherwise.
- **Observation** — payback and care alerts disclose that the block is a capital play.
- **Ledger/NAV** — at day 365 the block is a NAV asset, not revenue; `computeNav` includes it in structures (subject to condition write-down).
- **Invariants** — field block shape, structure uniqueness, inventory-lot uniqueness and ledger balance all run through `assertStateInvariants`.

**Technical support:** Partially functional — the capital-asset loop is wired; the monetization loop is not (P-01, P-02, P-03). **Economic viability:** Not verifiable from a source-only audit; source arithmetic proves no apple sale inside one 365-day year and a gross realizable value below establishment cost even at bearing. No fixed-seed run was performed, so no claim of seasonal profit or loss is made.
