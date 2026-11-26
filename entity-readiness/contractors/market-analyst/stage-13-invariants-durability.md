# Stage 13 — Invariants, guard paths, and 365-day durability

## Stage verdict

**Partially functional.** The fee/hours/visit mutations are invariant-safe across a tick and a year boundary, and the cash/unknown-source/owner-hour guards fail safely. But stale, wrong-phase and duplicate guards do not exist, `adviceVisits` never resets at the year boundary, and no fixed-seed 365-day analyst-using run was re-probed.

## Persona question

Does `assertStateInvariants` hold after advice, fee and sale, after `runTick` and across the year boundary? Do insufficient-cash, stale, wrong-phase and duplicate paths fail safely? Can a fixed-seed 365-day run using the analyst reach terminal state without harness faults or money minting?

## Evidence matrix

| Trace element | Evidence (exact symbol, file:line) | Evidence class |
|---|---|---|
| Public tool / action + schema | `get_advice` phase `*`, source/topic `info-advice.ts:44-54` | source-verified |
| Registration / availability predicate | single entry `registry.ts:124`; uniqueness `TOOL_BY_NAME` `:432-441` | source-verified |
| Handler | guards `:103-141`; mutation `:205-252` | source-verified |
| Engine mutation | ledger/cash/hours/visits; no inventory/field/herd write | source-verified |
| Scheduler / Night caller | `runTick` `tick.ts:80-106`; `assertStateInvariants` `:102-104`; no advice system `CANONICAL_SYSTEM_ORDER` `:26-43` | source-verified |
| Persisted state + invariants | hub `invariants.ts` cash check `:699-700`, safe integer `:967-968`; `adviceVisits` `state/types.ts:231` | source-verified |
| Observation / alert | no advice expiry alert `observe.ts:1669-1904`; postings `activity.postings` `:1898-1902` | source-verified |
| Ledger / NAV settlement | `postLedgerEntry` `info-advice.ts:208-224`; `scoreFarmRun` `scoring.ts:813-835` | source-verified |
| Durability artifact | 365-day, standard ruleset, seeds 1–3 `docs/reference/scripted-year-baseline.json` | committed-artifact |
| Exact source symbols | `assertStateInvariants`, `runTick`, `assertLedgerBalanced`, `idempotencyKey`, `uniqueNoticeId` | source-verified |

## Full trace

**Public tool / registration.** One entry, no duplicate (the `TOOL_BY_NAME` constructor throws on duplicates, `registry.ts:432-441`), no placeholder shadow. Phase `*` means no phase-boundary rejection can occur.

**Handler guards.** Insufficient cash (`info-advice.ts:119-128`), unknown source (`:103-112`) and owner-hour shortfall (`:129-141`) return the original `state` and no posting — non-destructive and safe. There is **no stale-topic guard, no wrong-phase guard (phase `*`), and no duplicate-request guard** (MA-03, MA-07). A duplicate succeeds and posts another 50,000¢ rather than failing safely.

**Engine mutation and invariants.** The success path refreshes `finance.cashCents` from the ledger (`info-advice.ts:232`), so the hub check `accountBalanceCents(ledger,'cash') === finance.cashCents` (`invariants.ts:699-700`) holds in the returned state. `assertSafeInteger` guards ledger totals (`ledger.ts:176-177`) and the hub requires safe-integer cash (`invariants.ts:967-968`). No advice field participates in any other domain invariant. `assertStateInvariants` runs at the end of every `runTick` (`tick.ts:102-104`) and on persisted reads, so the fee pair survives a tick and a year boundary. No money is minted: the only ledger movement is a balanced debit/credit pair (`:208-224`).

**Scheduler/Night durability.** `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`) has no advice system and nothing to carry over; there is no pending request to lose at a phase or year boundary. `adviceVisits` is incremented (`:249`) but never reset per year despite its "purchased this crop year" label (`state/types.ts:230-231`) — MA-09, Low; its only reader (`info-economy.ts:136`) is a descriptive count, so no gate depends on the stale value.

**Observation / ledger / scoring.** Postings are visible in `activity.postings` (`observe.ts:1898-1902`); NAV includes the reduced cash (`scoring.ts:508,813-835`). No advice expiry alert exists, so a 365-day agent is not nudged about freshness across the boundary.

**365-day run.** No dispatcher probe, no `bun test`, no full check chain and no live provider was run. The committed 365-day reference artifact is dated evidence for the scripted driver only, not proof that an analyst-using run reaches terminal state today. **Runtime not re-probed.**

## Positive and negative regression scenarios

- **Positive (target state):** A fixed-seed (e.g. seed 2, standard ruleset, 365 days) dispatcher run that buys analyst advice at least twice on different days must reach terminal state with `assertStateInvariants` passing on every tick, ledger balanced, `adviceVisits` reset at the year boundary, and no harness faults.
- **Negative (guard paths):** `INSUFFICIENT_FUNDS`, `UNKNOWN_ID`, `NO_OPERATOR` leave cash/NAV/ledger untouched (already passable from source). After the fix, duplicate and stale attempts must fail with specific `rejected` codes and no posting. Assert no `professional_fees` posting from `get_advice` ever appears without a matching cash credit of the same amount.

## Stage findings

MA-03 (High), MA-07 (Medium), MA-09 (Low). See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence label

All source rows **source-verified**; the 365-day statement is **committed-artifact**; no **runtime-probed** evidence exists in this audit.
