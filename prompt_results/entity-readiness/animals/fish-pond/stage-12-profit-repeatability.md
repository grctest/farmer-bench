# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional.** Source supports a pond cycle; no fixed-seed 365-day run was executed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runTick`/`buildObservation`/`postLedgerEntry`/`scoreFarmRun`/`assertStateInvariants` | `engine/tick.ts:80`, `engine/observe.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `state/invariants.ts:104` | source-verified |
| Season/growth/mortality/grade fields persist across ticks/year | `animal-enterprises.ts:177-200`, `:294-332` | source-verified |
| Guard paths fail safely | 21st pond, over-stock, out-of-season, work-order requirement, dead sale | source-verified |

## Full trace

- **Public tool / exact schema.** Full build→stock→night→work order→harvest→sell→care chain registered.
- **Handler / engine mutation.** Real handlers mutate ponds, inventory, ledger.
- **Night caller.** `runTick` 4 phases/day; `advanceAquacultureNight` night-only.
- **State + invariants.** Ponds/fish lots/receivables persist; invariants validate.
- **Observation / alert.** `get_fish_pond_status` and notices publish state.
- **Ledger / NAV.** Capital/stock/feed/care/disposal costs and graded sales post once.
- **Exact source symbols.** see `verification.md`.
- **Evidence class.** source-verified; **no runtime probe**.

## §3 specific checks

- Source arithmetic: 400000¢/acre + 300¢/fingerling + 500¢ care; 1.5 lb × 500¢/lb × 1.1 = 825¢/survivor at grade A — positive margin is plausible but **not runtime-proved**.
- **Economic viability: not verifiable.** Technical support: partially supported (FP-01 water, FP-02 worker binding).
