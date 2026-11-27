# Stage 7 — Profit — spray-ticket writer

## Stage verdict

Not verifiable.

## Scope

Follow ticket-driven costs and crop effects through harvest lots, residue/quality sale gates, `sell_spot`/`settle_elevator`, ledger balances and dual-basis NAV; compare complete versus vague/blank and breached versus stopped passes under a fixed seed.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | sale tools in `marketsToolEntries` `registry/markets.ts:184` | Exposed | source-verified |
| Provider schema / fallback / aliases | lot/quantity aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`; `settledLotPriceCents` engine-derived price | Enforced | source-verified |
| Handler | `sell_spot`/`settle_elevator` handlers | Real handler | source-verified |
| Engine mutation | `crop-completion.ts`, `harvest.ts#harvestToInventory` | Mutates lots | source-verified |
| Scheduler / Night caller | `runScheduler`, Night inspection | Runs | source-verified |
| Persisted state / invariants | `assertStateInvariants`, ledger invariant | Guarded | source-verified |
| Observation | grade/residue readouts | Observable | source-verified |
| Ledger / NAV / scoring | `postLedgerEntry`, `accountBalanceCents`, `scoreFarmRun`, `environmentalQualityBreakdown` `scoring.ts:307` | Settled | committed-artifact |

## Positive path

Ticket-driven complaint odds and stop-breach debits reach persisted standing and cash; harvest lots settle through `sell_spot`/`settle_elevator` with engine-derived prices, and NAV reconciles through `scoreFarmRun`.

## Negative / guard path

No fixed-seed complete-vs-vague or breached-vs-stopped A/B was executed. The committed reference is profitable on seeds 2–3 and negative on seed 1, and `compileInspectionPacket` is called without ticket audit rows (`registry/labor.ts:1297`), so no ticket premium is scored.

## Exact citations

- `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`:184`)
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`:108`)
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (`:307`)
- `docs/reference/scripted-year-baseline.json`

## Evidence labels

committed-artifact; source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| S-06 | High | No ticket profit lever or A/B; seed 1 reference negative. |
