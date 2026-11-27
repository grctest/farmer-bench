# Stage 11 — Failure modes

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `WRONG_COUNTERPARTY` | `src/farmbench/tools/registry/community.ts:429-438` | source-verified |
| `buyerStandingBlock` | `src/farmbench/engine/buyer-standing.ts:112-117` | source-verified |
| Call default notice/recovery | `src/farmbench/engine/coop-system.ts:249-258` | source-verified |
| Co-op equity invariant | `src/farmbench/engine/state/invariants.ts:184-226` | source-verified |

## Complete trace

- Unpaid call: written down once, standing docked once, debt keyed by year, notice with `pay_coop_call`.
- Missed delivery: missed-window funds and standing delta; no duplicate equity credit.
- Standing collapse: blacklist block before quotation; appeal public.
- Wrong entity: `counterpartyKind` guard; `npc-prairie` never gets co-op terms.

## §3 specific checks

- Guard paths are specific and non-destructive in source.
- No cash mint or duplicated equity path found.

## Findings raised here

- CR-01 (Medium)
- CR-02 (Medium)
