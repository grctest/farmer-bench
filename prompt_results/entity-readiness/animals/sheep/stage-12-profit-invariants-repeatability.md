# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional.** Source supports a coherent annual loop; a fixed-seed 365-day run was **not** executed, so economic viability and harness-fault freedom are not verifiable here.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `runTick` canonical system order executes herd/Night systems | `src/farmbench/engine/tick.ts:80` | source-verified |
| `buildObservation` exposes flock, lots, receivables | `src/farmbench/engine/observe.ts` | source-verified |
| `postLedgerEntry` posts cash once | `src/farmbench/engine/ledger.ts` | source-verified |
| `scoreFarmRun` includes herd/inventory/equipment | `src/farmbench/engine/scoring.ts:452-477` | source-verified |
| `assertStateInvariants` hub | `src/farmbench/engine/state/invariants.ts:104` | source-verified |
| Annual shear gate persists across year boundary | `animal-enterprises.ts:245` (`woolLastShearYearIndex`) | source-verified |

## Full trace

- **Public tool / exact schema.** Acquisition `buy_livestock`; ration/mineral, water, pasture, shear, drench, tag/vet, sales; all via registered tools.
- **Registration / availability.** See stage 1; no hidden caller-forged values in price/grade paths (stage 9).
- **Handler / engine mutation.** Tick advances growth, gestation, disease, ration, manure; sales settle inventory → cash; shear creates a wool lot once/year.
- **Scheduler/Night caller.** `runTick` calls `advanceHerdForTick`, `advanceHerdDisease`, `advancePredationNight`, apiary/aquaculture/automation nights in canonical order.
- **Persisted state + invariants.** Herd, lots, treatments, receivables, NAV survive ticks and yearIndex increments; `assertStateInvariants` validates.
- **Observation / alert.** `buildObservation` publishes state and next tools; rejection codes are specific.
- **Ledger / NAV settlement.** Balanced postings; NAV includes herds/inventory/structures; no double posting found at source.
- **Exact source symbols.** `runTick` `tick.ts:80`; `scoreFarmRun` `scoring.ts`; `assertStateInvariants` `invariants.ts:104`.
- **Evidence class.** source-verified; **no runtime probe**, so no `runtime-probed` claim is made.

## §3 specific checks

- Guard paths fail safely at source: out-of-range flock (stage 1), cattle mineral-mix (stage 3), second shear (stage 8), withdrawal sale (stage 9), dead sale (stage 11).
- **Repeatability:** fractional litter accumulator, `woolLastShearYearIndex` and genetics ledger are persisted fields, so a second season is structurally supported; not runtime-probed.
- **Economic viability:** not established. No fixed-seed dispatcher run was executed (not authorized), and committed artifacts are dated evidence only. Technical support and economic viability are reported separately: **technical = partially supported; economic = not verifiable**.
