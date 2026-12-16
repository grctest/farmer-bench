# Stage 3 - Stocking and care

Verdict: **Fully functional**.

Goal: `stock_fish_pond` and `manage_fish_pond` accept positive integer fingerlings under a per-acre cap, charge fingerling/feed cost, stock once, record care, and recover from bad cash or an invalid pond.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tools | `stock_fish_pond` (`crop-animal-expansion.ts:551`), `manage_fish_pond` (`:740`) |
| Engine | `stockFishPond`, `careForFishPond` (`src/farmbench/engine/animal-enterprises.ts`) | source-verified |
| One-time stocking | a stocked pond refuses a second stock (state-derived `stocked` fields) | source-verified |
| Capacity | per-acre cap from pond acres; positive integer fingerlings; `INVALID_QUANTITY`-style refusals | source-verified |
| Costs | fingerling price plus feed charge through the ledger | source-verified |
| Care | `aerateFishPond`, `treatFishPond`, `repairFishPond` restore oxygen, cut disease, rebuild structure at published costs; second same-day care returns `ALREADY_CARED` | source-verified |
| Water state | `oxygenPct`, `pondOxygenPct` decaying to `POND_OXYGEN_ALERT_PCT` 60 | source-verified |
| Recovery | `INSUFFICIENT_FUNDS` and `UNKNOWN_POND`-style codes are non-destructive | source-verified |

## Gate results

- Exposed/reachable: pass - a built pond is the prerequisite and the enabling tool is named.
- Executed: pass - synchronous mutations with one-time stocking.
- Effective: pass - oxygen, disease, structure change.
- Observable: pass - `POND_*` notices fan out to their enabling tools.
- Settled/durable: pass - pond state persists and is invariant-checked.
- Repeatable: pass - care repeats on cooldown.

No findings at this stage.
