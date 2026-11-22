# Stage 5 — Repair cost

Is the repair really charged and settled, or is the burst a notice-only event? **It is genuinely charged.** `agronomy.ts` posts a balanced ledger entry and debits cash for each burst field, once per field-year. Residual issues are consistency (the settlement reads the constant rather than the outcome), a dead duplicate cost helper with a different price, and duplicate source files.

## What works

- `BURST_PIPE_REPAIR_COST_CENTS = 65_000` (i.e. **$650**) is a real frozen constant (`src/farmbench/engine/water-rights.ts:537`), returned as `repairCostCents` by `burstPipeOutcome` (`:576-585`).
- `burstRepairs` accumulates one entry per burst field (`agronomy.ts:534,680`) and settlement computes `burstCostCents = burstRepairs.length * BURST_PIPE_REPAIR_COST_CENTS` (`:1209`).
- A balanced posting is made through `postLedgerEntry` with `repairs` debit / `cash` credit for the full amount, memoed with the burst field ids (`agronomy.ts:1210-1229`). [[lat.md/finance#Ledger]]
- Cash is actually reduced: `finance.cashCents: state.finance.cashCents - burstCostCents` in the resulting state (`:1234-1240`), and the ledger/cash equality is guarded by the shared invariant hub in [[lat.md/invariants#Invariant hub]].
- The notice is deduplicated by `NOTICE-BURST-PIPE-<field>-<year>` (`agronomy.ts:674-689`), so one 65,000¢ charge per field per crop year at most. Multiple irrigated fields each add one charge (`:1209` counts `burstRepairs.length`).
- The charge is on the Night settlement path inside the canonical agronomy system (`agronomy.ts#createAgronomySystem`), so it runs for every caller of `runTick` — dispatcher, scripted driver and provider seasons alike ([[lat.md/simulation#Tick ordering]], [[lat.md/finance-night#Night finance internals]]).
- Nearby settlement surfaces are real too: `servicePivot` posts its 6,000¢ via `pay()` (`water-operations.ts:97-117,294-300`), and frost protection posts 18,000¢ (`:119-165`). These are separate priced actions, not substitutes for the burst bill.

## What is broken or missing for an AI agent

- **F-08 (low) — the settled amount does not come from the outcome.** `burstPipeOutcome` returns `repairCostCents` (`water-rights.ts:565-585`), but `agronomy.ts:1209` ignores it and recomputes from `BURST_PIPE_REPAIR_COST_CENTS`. Today the numbers agree; a future change to the helper's return value (e.g. severity-scaled damage) would silently fail to reach the ledger. Prefer `sum(burstOutcomes.map(o => o.repairCostCents))` and keep one source of truth.
- **F-06 (medium) — a dead, conflicting duplicate cost path.** `resolveNightEmergency` (`src/farmbench/engine/labour-management.ts:246-298`) lists `burst_pipe` in `NIGHT_EMERGENCY_KINDS` (`:159-163`) with 4 needed hours (`:168-174`) and a default repair bill of **45,000¢** (`:270-275`), returned in `NightEmergencyOutcome.repairBillCents`/`lossCents` (`:227-238,288-297`). A source-wide search finds no production caller of `resolveNightEmergency`; it is an unwired helper that advertises a different burst price from the live 65,000¢. [[lat.md/machinery-labor#Hiring, morale, and comp]]
- **F-07 (low) — byte-identical duplicate source file.** `src/farmbench/engine/agronomy.ts.new` is identical to `agronomy.ts` (45,249 bytes, 1,266 lines, verified by hash and line diff). It is not imported (TS imports resolve `./agronomy.ts`), so it is dead weight and a drift hazard: a future repair-price edit applied to only one copy would be invisible to `lat check` and the running engine.
- No receipt data on the tool surface: an agent that wants to reconcile the $650 cannot query a single `burstRepairs` record — only the notice (`BURST_PIPE`) and the ledger entry (`Burst irrigation pipe repair (...)`) remain (Stage 1).
- `BURST_PIPE_REPAIR_COST_CENTS` is a provisional constant with no calibration reference in the catalog/provisional register, unlike other priced mechanics ([[lat.md/catalog-domains#Registers and realism data]]); the cost is real but its magnitude is uncalibrated.

## How to fix

- Store the outcome objects, not just field ids: change `burstRepairs` to carry `repairCostCents` from `burstPipeOutcome` and sum those in `:1209`, making `burstPipeOutcome` the single pricing authority.
- Either wire `resolveNightEmergency` into a real night-emergency tool with the engine-derived 65,000¢ figure, or delete the `burst_pipe` kind and its 45,000¢ default (`labour-management.ts:159-174,246-298`) so there is one published price.
- Delete `src/farmbench/engine/agronomy.ts.new` from the tree (and add a guard against `*.new` files in `scripts/check-architecture.ts` or `scripts/check-orphan-modules.ts`).
- Echo the charge in observation (`burstRepairCents`, `burstFields`) and in a read tool, and register `BURST_PIPE_REPAIR_COST_CENTS` in the provisional/source register or give it a catalog-backed value.

## Evidence

Source-verified: `water-rights.ts:537,565-585`; `agronomy.ts:534,674-689,1207-1240`; `labour-management.ts:159-174,227-238,246-298`; `water-operations.ts:97-117,119-165,294-300`; `agronomy.ts.new` byte comparison (45,249 bytes / 1,266 lines, identical); [[lat.md/finance#Ledger]], [[lat.md/invariants#Invariant hub]], [[lat.md/catalog-domains#Registers and realism data]]. Runtime probe unavailable (environment EIO), see folder README.
