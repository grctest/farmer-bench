# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Partially functional.** The settlement, scoring and invariant spine is real and source-verified, but a feedlot-specific 365-day reconciliation cannot be claimed from this audit: no dispatcher probe was authorized, the published reference is a generic scripted driver, and the live tick's start weight makes the advertised 180-day finish unreachable.

## Evidence matrix

| Claim | Evidence class | Source | Finding |
|---|---|---|---|
| `runTick` runs canonical systems then invariants | source-verified | `src/farmbench/engine/tick.ts:80-105` | — |
| `postLedgerEntry` rejects unbalanced postings | source-verified | `src/farmbench/engine/ledger.ts` (`postLedgerEntry`, `assertLedgerBalanced`) ; called in `invariants.ts:698` | — |
| `scoreFarmRun` includes livestock/receivables/inventory | source-verified | `src/farmbench/engine/scoring.ts:469-488`, `:488`, `:661-668`, `:813` | — |
| Receivable settles once on pickup day | source-verified | `market-system.ts:764-809` (`settleDueProcessing`) called `:255` | — |
| Invariants survive tick/phase/year boundary | source-verified | `runTick` validation `tick.ts:102-104`; `endPhase` `facade.ts:270`; `assertStateInvariants` `invariants.ts:89` | — |
| Published reference profitable flags checked | committed-artifact | `README.md:3-5`, `CHANGELOG.md:3-20`, `docs/reference/scripted-year-baseline.json` | not feedlot-specific |
| Feedlot 180-day finish reaches 650 kg | source-verified (impossible under live constants) | 250 kg start `livestock.ts:57` + 1.5 kg/day `livestock-growth.ts:59` ⇒ ~267 days | FL-03 |
| Second pen repeats grade memory | source-verified (fail) | Grade never persisted statefully (literal `'A'`) | FL-02 |
| Guard paths fail safely | source-verified | over-capacity `registry-livestock-sales.ts:1185`; broken phase `registry-livestock.ts:470`; withdrawal `livestock-sale-gate.ts:292`; grass-only grade hit absent FL-02 | — |

## Full trace

- **Public tools / schemas.** `runTick` is engine-internal; agent surface is `end_phase`/`end_day`/`advance_one_day` plus the mutation tools in stages 1–11. Readouts: `get_observation`, `get_herd_status`, `get_mmp_status`, `get_profit_levers`, `get_upcoming_obligations`.
- **Registration / availability.** Clock tools registered in `tools/registry/clock.ts`; all single-entry.
- **Dispatcher path / handler.** `createSession` `runner/dispatcher.ts:355` binds systems from `createStandardSystems` (`systems.ts:157`), `expectedSystems` from `standardSystemNames` (`:136`); `invokeTool` commits handler results to `session.run.state`; batch path provides rollback (`invokeBatch`, `tools.md:17`).
- **Engine mutation (reconciliation chain).**
  1. Acquisition: `buyLivestock` posts `livestock`/`cash` (`registry-livestock-sales.ts:1245`).
  2. Ration/water/vet costs: feed posting `livestock-tick.ts:491-511`; vet `registry-livestock-husbandry.ts:860`; care costs `animal-care.ts:267`.
  3. Gain/manure/health: `advanceHerdForTick` `livestock-tick.ts:536-1265` → `updateLivestock` `livestock.ts:175`.
  4. Carcass sale: `send_to_processing` receivable `markets.ts:1189-1205` or `process_livestock` lot `animal-care.ts:897-929` + `sellLivestockProduct` cash.
  5. Night settlement: `settleDueProcessing` `market-system.ts:764`; finance night passes `finance-system.ts#createFinanceSystem`.
  6. NAV: `scoreFarmRun` `scoring.ts:813`; liquidity haircuts `:657-668`.
  7. Invariants: `assertStateInvariants` `invariants.ts:89`, `assertLedgerBalanced` `:698`.
- **Scheduler / Night caller.** Standard system order `systems.ts:136-154` includes scheduler, livestock, machinery, labor, markets, finance; `runTick` enforces exact set (`tick.ts:87-90,130-148`).
- **Persisted state + invariants.** `state` snapshot hash recomputed (`facade.ts#stateHash`), snapshot dedupe, canonical ids. Live invariants check ledger balance, unique ids, non-negative finite head/reserves/inventory, catalog references.
- **Observation / alert.** `get_profit_levers` lists revenue/cost levers with prerequisite tools; `get_upcoming_obligations` payable wall; `buildObservation` `cashFlow` view 14 days.
- **Ledger / NAV settlement.** Cash from ledger (`accountBalanceCents`), receivables at par, livestock at 0.85 haircut (`scoring.ts:661`), inventory/growing/perennial at 0.85, capital assets buckets. No double count on processing (lot *or* receivable depending on outlet; both paths remove head).
- **Exact symbols.** `runTick` `engine/tick.ts:80`; `assertStateInvariants` `engine/state/invariants.ts:89`; `postLedgerEntry` `engine/ledger.ts`; `scoreFarmRun` `engine/scoring.ts:813`; `settleDueProcessing` `engine/market-system.ts:764`; `createSession` `runner/dispatcher.ts:355`; `invokeBatch` `runner/dispatcher.ts`.
- **Evidence class:** source-verified for wiring; committed-artifact for published reference; no runtime-probed evidence.

## Verification limits

- No fixed-seed dispatcher probe was executed (operator authorization required and not held): **runtime behavior not re-probed**.
- The published reference (`README.md:3-5`) is a crop-and-layer scripted driver; it does not establish feedlot-pen profitability. No persona-pure feedlot NAV delta was measured.
- Source arithmetic (seed-independent) shows the advertised 180-day finish cannot occur with the live tick's 250 kg start; this is a defect proof, not a runtime success claim.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | All read/write tools exposed. |
| Reachable | Pass | Standard session binds all systems. |
| Executed | Pass (source) | Full mutation→settlement→scoring→invariant chain wired. |
| Effective | Partial | Grade/phase mechanics missing; 180-day target impossible. |
| Observable & recoverable | Pass | Observation, levers, obligations, specific reject codes. |
| Settled & durable | Pass | Ledger/NAV/invariants survive tick/year boundary in source. |
| Repeatable & economical | Partial | Second pen repeatable in source; **economic viability not verifiable** from this audit. |
