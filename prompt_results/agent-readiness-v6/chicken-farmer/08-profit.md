# Stage 8 — Profit (chicken)

**Gate verdict: Not verifiable (economic).** No fixed-seed chicken-only 365-day margin exists in the repo artifacts, and no run was executed for this audit. Technical settlement plumbing (ledger/NAV/invariants) is source-complete; persona profitability is unproven in both directions.

| Trace element | Evidence (exact symbol) | Class |
|---|---|---|
| Ledger | `postLedgerEntry` (`engine/ledger.ts:147`) rejects unbalanced postings; every traced chicken money path posts balanced pairs (buy, hatch eggs, molt, feed value, collect, process, sell, chores, vet) | source-verified |
| Night settlement | `createFinanceSystem` (`engine/finance-system.ts`) composes >20 ordered Night passes incl. `advanceManureStorageNight` (`:200`); tick order fixed in `tick.ts#CANONICAL_SYSTEM_ORDER` | source-verified |
| NAV/scoring | `scoreFarmRun` (`scoring.ts:1033`): inventory = Σ lot `valueCents` + feed reserves (`:565-573`), livestock = Σ `herd.valueCents` (`:591-594`), receivables from ledger account; terminal basis forced-liquidation if bankrupt (single `bankruptcyReason` authority) | source-verified |
| Invariants | `assertStateInvariants` every tick (`tick.ts:116-118`): ledger balanced, cash = ledger cash (summary tier), poultry/predation bounds, unique ids, coverage | source-verified |
| Committed reference | Mixed scripted driver (crop-and-layer, **not** chicken-only): seeds 1–3 profit −23,045,970 / −27,508,202 / −16,597,981¢, `profitable:false`, `harvestedCropLots:0` (`docs/reference/scripted-year-baseline.json:14-44`; repeated in `README.md:3`) | committed-artifact |
| Persona margin | **None.** No layer-only or broiler-only fixed-seed driver/artifact was found in `runner/` traces (scripted driver is the mixed crop-and-layer driver, `lat.md/runner-scripts.md:9-13`) | source-verified (absence) |

**Repeatability (source):** a second broiler cycle is mechanically possible — buy (merges into surviving herd), 6-day arrival standstill, grow/process/sell — and a second layer cycle requires culling spent hens through `process_livestock`/`send_to_processing` then buying point-of-lay pullets (the only in-horizon path; hatchery pullets need 147 d to lay, source arithmetic). Year-boundary persistence is by state schema (herd/poultryCycle/feeds carry in `FarmState`); no tick/harness fault was found statically, but terminal-state reachability over a full agent-played 365 days is **not probed**.

**Separate results:** technical Partially functional; economic **Not verifiable**. Neither generic reference profitability (negative here) nor catalog arithmetic (wide gross margin, see 06-production) establishes persona profit.
