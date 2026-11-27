# Stage 13 — Profit, invariants and repeatability

**Verdict: Partially functional.** Source supports an annual apiary loop; no fixed-seed 365-day run was executed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runTick`/`buildObservation`/`postLedgerEntry`/`scoreFarmRun`/`assertStateInvariants` | `engine/tick.ts:80`, `engine/observe.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `state/invariants.ts:104` | source-verified |
| Mite growth/queen failure/winter loss/regrowth persist | apiary catalog + colony state (stages 3–6) | source-verified |
| Guard paths fail safely | buy redirect, 31st colony, withdrawal harvest, smoke taint, dead contract | source-verified |

## Full trace

- **Public tool / exact schema.** Full establish→feed→treat→harvest→contract→winter chain registered.
- **Handler / engine mutation.** Colony/lot/contract state mutates through real handlers.
- **Night caller.** `runTick` 4 phases/day across 365 days.
- **State + invariants.** Apiary colonies, lots, receivables, NAV persist; invariants validate.
- **Observation / alert.** `buildObservation` publishes state and enabling tools.
- **Ledger / NAV.** Balanced postings; scoring includes apiary lots.
- **Exact source symbols.** see `verification.md`.
- **Evidence class.** source-verified; **no runtime probe**.

## §3 specific checks

- Repeatability structurally supported; not runtime-proved.
- **Economic viability: not verifiable.** Technical support: partially supported (HB-01 worker binding, HB-05 fee authority).
