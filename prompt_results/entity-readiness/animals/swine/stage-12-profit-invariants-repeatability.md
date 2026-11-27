# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional.** Source supports the annual loop; no fixed-seed 365-day run was executed, so economics and harness-fault freedom are not verifiable.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runTick` canonical order | `src/farmbench/engine/tick.ts:80` | source-verified |
| Observation / ledger / scoring / invariants hub | `engine/observe.ts`, `engine/ledger.ts`, `engine/scoring.ts`, `state/invariants.ts:104` | source-verified |
| Farrowing memory persisted | `herd.lastFarrowingYearIndex/Day`, `litterAccumulator` (`livestock-breeding.ts:295-305`) | source-verified |
| Guard paths fail safely at source | buy caps (stage 1), ration (stage 3), disease (stage 5), sale (stage 9) | source-verified |

## Full trace

- **Public tool / exact schema.** Full buy→ration→facility→breeding→care→processing→sale tool chain is registered.
- **Registration / availability.** Provider-visible; no runtime availability probe.
- **Handler / engine mutation.** Tick systems and synchronous sale/husbandry paths mutate persisted truth.
- **Scheduler/Night caller.** `runTick` with 4 phases/day, yearIndex increments.
- **State + invariants.** Herd/lot/receivable state persists; invariants validate bounds.
- **Observation / alert.** `buildObservation` publishes state and enabling tools.
- **Ledger / NAV.** Balanced postings; scoring includes herd/inventory/structures.
- **Exact source symbols.** `runTick` `tick.ts:80`; `scoreFarmRun` `scoring.ts`; `assertStateInvariants` `invariants.ts:104`.
- **Evidence class.** source-verified; **no runtime probe**.

## §3 specific checks

- Guard paths listed in prompt fail safely at source; dispatcher idempotency not probed.
- Repeatability: 160-day interval, 0.4 replacement, colostrum and disease memory are persisted fields, so a second cycle is structurally supported; not runtime-proved.
- **Economic viability: not verifiable.** Technical support: partially supported (one High compliance gap, SW-01).
