# Stage 6 — Sales

Stage verdict: **Partially functional** (F19-02, Medium). Evidence: **source-verified**.

## Scope

Settle both outputs through `sell_spot`, `sell_forage`, `sell_product` or apiary harvest/sale paths without cross-contaminating lots or bypassing withdrawal, lien or quality gates; forage head-day budget enforcement.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | sale tools registered once for each output. | source-verified |
| Reachable | Lot/withdrawal/lien/quality prerequisites. | source-verified |
| Executed | `sellSpotLot`/`sellLivestockProduct`/`harvestApiaryHoney` settle real lots. | source-verified |
| Effective | `setForageBudget` head-day budget is read only by alerts/observation, not the feed action (F19-02). | source-verified |
| Observable/recoverable | Forage cover alerts disclose budget; specific sale gate rejections. | source-verified |
| Settled/durable | Each output lot consumed once; `consumeInventoryQuantity`. | source-verified |
| Repeatable/economical | Caller-controlled prices rejected; combined NAV via `scoreFarmRun`. | source-verified |

## Complete trace

- **Public tool / action and schema:** `sell_spot`, `sell_forage`, `sell_product`, apiary harvest/sale tools.
- **Registration and availability predicate:** `marketsToolEntries`, `registry-livestock-sales.ts#sellLivestockProduct`, apiary-harvest registry.
- **Handler:** `sellSpotLot`, `sellLivestockProduct`, `harvestApiaryHoney` consume lots and post cash.
- **Engine mutation:** `setForageBudget:1086` writes budget; `forageAlerts:1189-1201` reads `forageCoverDays`; feed action (registry-livestock.ts) never enforces it (F19-02).
- **Scheduler / Night caller:** None at sale; synchronous.
- **Persisted state and invariants:** Lot identity; `assertStateInvariants`.
- **Observation / alert:** Forage cover and sale gate readouts with enabling tools.
- **Ledger / NAV / settlement:** Separate lot settlement; combined NAV; caller prices ignored.

Exact source symbols: src/farmbench/tools/registry/markets.ts#marketsToolEntries; src/farmbench/engine/markets.ts#sellSpotLot; src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity; src/farmbench/engine/forage.ts#setForageBudget:1086 / #forageCoverDays:1133 / #forageAlerts:1189-1201; src/farmbench/engine/scoring.ts#scoreFarmRun.

## Positive path

Set a forage budget covering planned head-days and feed within it; assert no warning and correct inventory draw, then settle both outputs.

## Negative / guard path

Feed beyond the budget; assert a specific non-destructive rejection/warning (currently advisory only — F19-02) with unchanged excess inventory.

## Findings raised in this stage

F19-02. See `findings-and-fixes.md` for the ranked fix and proposed regressions.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`; `forage.ts` unchanged). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
