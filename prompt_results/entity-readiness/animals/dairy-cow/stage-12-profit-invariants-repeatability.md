# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional.** Source supports the annual loop; no fixed-seed 365-day run was executed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runTick` canonical order / `buildObservation` / `postLedgerEntry` / `scoreFarmRun` / `assertStateInvariants` | `engine/tick.ts:80`, `engine/observe.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `state/invariants.ts:104` | source-verified |
| Lactation/genetics/mastitis memory persist across yearIndex | `lactationDay`, `genetics.records`, `herd.scc/mastitis` | source-verified |
| Guard paths fail safely at source | purchase caps, TMR, tank, mastitis/HPAI, dead sale | source-verified |

## Full trace

- **Public tool / exact schema.** Full buy→TMR→milking→breeding→sale chain registered.
- **Handler / engine mutation.** Tick and synchronous tools mutate persisted truth.
- **Night caller.** `runTick` 4 phases/day across 365 days.
- **State + invariants.** Cow/tank/lot/receivable state persists; invariants validate.
- **Observation / alert.** `buildObservation` publishes state and enabling tools.
- **Ledger / NAV.** Balanced postings; NAV includes herd/inventory/milk lots.
- **Exact source symbols.** stage 12 symbol list in `verification.md`.
- **Evidence class.** source-verified; **no runtime probe**.

## §3 specific checks

- Repeatability structurally supported; not runtime-proved.
- **Economic viability: not verifiable.** Technical support: partially supported (DC-01/DC-02/DC-03).
