# Stage 04 - Dormant pruning and annual work

Verdict: **Fully functional**. The dormant window, wrap-aware once-per-season guard, paid ledger posting and the unpruned x0.85 harvest penalty all exist and are consequential. One Low (L-06) on frost re-stamping after a prune.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `prune_perennial_block` (`registry/perennial-blocks.ts:241`), order 146.7 (`:239`), phase `M/A/E`. The generated fallback schema exposes `field_id` only through the shared migration vocabulary; see H-01 for the provider-schema gap. |
| Reachable | pass | No prerequisite; requires an established block and a day inside the wrap window 350-70 (`perennial-blocks.ts:520-527`). |
| Executed | pass | `pruneBlock` computes the care-season id (`:528-536`), rejects a repeat season (`:534-536`), checks cash (`:537-543`) and applies the patch through `applyBlockWork` (`:546-563`). |
| Effective | pass | `perennialBlockFactor` multiplies quality by 0.85 when the current care season has no prune (`:1481-1487`); harvest quantity and grade consume that factor (`:1010-1022`). |
| Observable | pass | `perennial:prune:<fieldId>` alert with expected window, next opening and enabling tool `prune_perennial_block` (`perennial-blocks.ts:1679-1702`); block view publishes last prune year and next tool (`:1539`, `:1579`, `:1583-1596`). |
| Settled | pass | One `labor`/`cash` ledger entry (`applyBlockWork`, `:625-632`) and one block patch (`:623-624`); no other posting. |
| Repeatable | pass | Once per dormant season via `lastPruneSeasonStartYear`, which survives the New Year boundary (`:367-396`, `:528-536`). |

## Trace

- Window: `inWindow(day, 350, 70)` (`perennial-blocks.ts:356-358`, `:525`).
- Season identity: `careSeasonStartYear` (`:367-375`); `lastPruneSeasonStartYear` reads the persisted season, falling back to legacy `lastPruneYearIndex`/`lastPruneDay` (`:378-396`); `pruneBlock` persists it (`:553-561`).
- Cost: `max(1, round(acres * pruneCostCentsPerAcre))` (`:537-540`); `INSUFFICIENT_FUNDS` when cash is short (`:541-543`).
- Ledger/patch: `applyBlockWork` (`:613-646`) -> `postLedgerEntry` labor debit/cash credit (`:625-632`) -> `finance.cashCents` from the ledger (`:639-642`).
- Penalty: `perennialBlockFactor` (`:1481-1487`).
- Frost recovery: a completed prune clears a persisted `frostInjuryPct` and stamps `lastFrostInjuryYearIndex` (`:557-560`); the stamp suppresses further cold injury in the same crop year (`:745`).
- Owner hours: `PERENNIAL_OWNER_HOURS.prune = 2` (`registry/perennial-blocks.ts:31-33`); gate `:42-64`; charge `:67-87`.
- Alerts: `perennialBlockAlerts` prune branch (`perennial-blocks.ts:1679-1702`).

## Findings

- **L-06** (Low): a prune that clears an injury stamp also blocks any later cold re-stamp for the rest of the crop year. See `findings-and-fixes.md#L-06`.

## Not verified

- Runtime success of the dispatcher path: **runtime not re-probed**.
