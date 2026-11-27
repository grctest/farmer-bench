# Stage 1 — Identity and terms (option position)

Verdict: **partial** — premium math is catalog-/state-derived with volatility floor 20, but the read schema and status disclosure are incomplete. Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `optionPremiumCentsPerUnit` exists | source-verified | `engine/options.ts:114-131` | pass |
| Default volatility 20 with catalog floor | source-verified | `options.ts:88`, `#optionCatalogPremiumCentsPerUnit:48-57` | pass |
| `get_options` single entry, phase `*`, readOnly | source-verified | `advanced-systems.ts:166` | pass |
| Premium ignores caller marks, uses engine close | source-verified | `advanced-systems.ts:695-725,836-841` | pass |
| Exported schema admits `side`/`positionId` | source-verified | `input-schema-fallbacks.ts`: 0 hits | **fail (F-01)** |
| `get_options` names next enabling tool | source-verified | `advanced-systems.ts:196-226` | **fail (F-09)** |

## Full trace

- **Public tool/action + schema:** `get_options` / `get_positions`; generated schema has `contractId`, `quantity`, `strikeCentsPerUnit` but not `side`/`positionId` (F-01).
- **Registration/availability:** `advancedSystemsToolEntries`, one entry; no availability predicate.
- **Handler:** `advanced-systems.ts#get_options:170-226` maps positions with intrinsic/mark values and catalog premium floor.
- **Engine mutation:** none (read-only).
- **Scheduler/Night:** `market-system.ts#...:1448` and `financial-lifecycle.ts:93` compute nightly marks/settlements.
- **Persisted state/invariants:** `state.options.positions`, `lastTradeDay`; `invariants-advanced-systems.ts` validates option state.
- **Observation/alert:** status reports positions, open count, mark source; no enabling tool or expiry deadline (F-09).
- **Ledger/NAV:** premium posted at open; mark values informational until settlement.
- **Fix refs:** F-01, F-09.
