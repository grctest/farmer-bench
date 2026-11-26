# Stage 12 — Profit, invariants and repeatability

Persona: seed `farmbench-audit-baling-2026`, `standard`, default opening, 365-day horizon. **Source-verified arithmetic only**; no fixed-seed 365-day runtime run executed, so no profitability or terminal-state success is claimed.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | all tools present |
| Reachable | Pass | reachable in M/A/E with external labour allowed |
| Executed | Pass (source) | dispatcher path traced end to end |
| Effective | Pass | recorded cost, no feed minted |
| Observable + recoverable | Partial | CB-04, CB-05 |
| Settled + durable | Partial | CB-01, CB-02, CB-06 |
| Repeatable + economical | Partial | deterministic pool; guard paths fail open for fractional acres and expire without penalty |

## Evidence matrix

| Claim | Exact source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Quote → booking → penalty/honour → locked cost → NAV reconciliation | `contractor-capacity.ts:229-318,343-354`; `machinery.ts:1093-1189,1451-1475`; `coop-system.ts:402-515`; `scoring.ts:813-853` | source-verified | Pass for integer-cost paths |
| Repeat cycle uses same seeded pool | `contractorPoolCrewDays(seed,service,weekIndex)` (`contractor-capacity.ts:90-107`) — week-index keyed, no year term | source-verified | Partial: deterministic but not reseeded per year; capacity context leaks across year boundary (CB-08) |
| Standing/quote history persist | `reputation.ts:142-150`; `scheduled` persisted; quotes recomputed from seed (no history seam) | source-verified | Pass for standing; quotes are deterministic recomputation, not persisted history |
| Guard: peak starvation fails safely | `contractor-capacity.ts:283-317` → result code, no mutation | source-verified | Pass |
| Guard: wet swath / 0% capacity / wrong phase / cancellation / phantom feed | wet swath farmer-owned (`forage.ts`), 0% (`contractor-capacity.ts:283` + `commercial-helpers.ts:12-14`), phase (`registry.ts:452-468`), cancel (`machinery.ts:1451-1502`), no feed (`coop-system.ts:321-399`) | source-verified | Pass except fractional acres (CB-01) and expiry penalty (CB-06) |
| Terminal 365-day state reachable without harness faults | not probed; source shows CB-01 fault path from a legal agent argument | source-verified impossibility for that path | Fail |
| Reference/profitability evidence | `README.md:3-5` and `CHANGELOG.md` claim seed-specific reference results | committed-artifact | Not applicable to entity profitability; **not runtime-probed** |

## Full trace

- **Public tool/action + schema:** full public surface used across stages 1–11.
- **Registration/availability predicate:** `registry.ts:380-517`.
- **Handler:** `machinery.ts:885-1505`.
- **Engine mutation:** contractor-capacity helpers + `scheduled` payable + ledger + reputation; no feed.
- **Scheduler/Night caller:** `labor-system.ts:606-611`, `tick.ts:80-106`.
- **Persisted state + invariants:** `assertStateInvariants` (`invariants.ts`) runs each tick; it checks scheduled id uniqueness but not booking amount integrality or penalty-on-expiry.
- **Observation/alert:** as stage 11.
- **Ledger/NAV settlement:** `postLedgerEntry` (`ledger.ts:132-189`), `scoreFarmRun` (`scoring.ts:813-853`).
- **Exact source symbols:** as in the matrix. Evidence class **source-verified**; no runtime claim.

## Stage verdict

Repeatability is **partially supported in source**. The hire is a pure NAV cost by design (recorded only), so positive economics must come from the farmer's own curing; **economic viability is Not verifiable** from a source-only audit, and a harness-fault path (CB-01) prevents claiming a fault-free 365-day run for all legal inputs.
