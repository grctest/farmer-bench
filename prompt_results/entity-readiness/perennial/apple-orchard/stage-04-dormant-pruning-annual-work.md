# Stage 4 — Dormant pruning and annual work (`apple`)

**Stage verdict: Partially functional.** Window, once-per-year guard, payment and the harvest penalty are live; labor capacity is not charged.

## Evidence matrix

| Claim | Class | Source symbol / location | Result |
|---|---|---|---|
| Dormant window 350–70 with wrap-around admission | S | `src/farmbench/engine/perennial-blocks.ts#inWindow:201–203`; profile `:30–31`; `pruneBlock:289` | pass |
| Once-per-year `lastPruneYearIndex` guard | S | `src/farmbench/engine/perennial-blocks.ts:292–294` | pass |
| Charge `acres × pruneCostCentsPerAcre` (24,000¢/ac) via `applyBlockWork` | S | `src/farmbench/engine/perennial-blocks.ts:295–314`, `#applyBlockWork:364–397` | pass |
| Unpruned block suffers `perennialBlockFactor × 0.85` at harvest | S | `src/farmbench/engine/perennial-blocks.ts:648`; consumed by `#harvestBlock:454` | pass |
| Alert `perennial:prune:<field>` with enabling tool | S | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts:711–725`; wired at `observe-views.ts:2794` | pass |
| Work consumes scheduled crew capacity / machine hours | S | no scheduler caller; grep of `scheduler`/`work-order` in `perennial-blocks.ts` is empty | **fail P-07** |
| Care-window disclosure on rejection | S | `src/farmbench/tools/registry/perennial-blocks.ts#careWindowData:29–53`, used at `:108–124` | pass |

## Full trace

- **Tool/action** — `prune_perennial_block` (order 148, `field_work`, `M/A/E`), `fieldId|field_id`.
- **Registration/availability** — single entry; no domain prerequisite; reachable from the opening state in any interactive phase.
- **Handler** — `registry/perennial-blocks.ts:108–125`; success and rejection both include `expectedWindow`, `windowOpen`, `nextOpenDay`.
- **Engine mutation** — `pruneBlock` validates field/block/profile/window/year/cash then calls `applyBlockWork`, which patches `lastPruneYearIndex` and `lastPruneDay`, writes a balanced `labor`/`cash` ledger pair and recomputes cash.
- **Scheduler/Night** — none. `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:627`) has no perennial pass; no work order is created, so no `activate_work_order` path exists for pruning (P-07).
- **Observation** — `perennialBlockAlerts` emits severity `high` when `daysPastWindow > 30` (`:715–724`), message includes the window and days late, enabling tool `prune_perennial_block`; the tool is registered so `enabling-tool-integrity` resolves it.
- **Ledger/NAV** — `labor` debit / `cash` credit once; no NAV change from pruning itself; the quality effect reaches the fruit lot at harvest.
- **Invariants** — block shape validation at `invariants-extra.ts:382–399`; ledger balance at `assertStateInvariants`.

Rejection codes `UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS` are specific and non-destructive; the next in-window day can retry.
