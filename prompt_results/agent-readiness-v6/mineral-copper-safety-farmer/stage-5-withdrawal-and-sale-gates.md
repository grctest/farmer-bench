# Stage 5 — Withdrawal and sale gates (mineral farmer)

**Stage verdict: Partially functional.** Copper withdrawal persists in ticks/days and blocks outlets through the authoritative gate, but the 100-head attribution cap yields different scope across detail levels and the gate has no `attributionCapped` field (MN-01).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Withdrawal persists in ticks/days | `COPPER_TOXICITY_WITHDRAWAL_DAYS:75` (28 days = 112 ticks), `withdrawalTicksRemaining:66` | source-verified | pass |
| Authoritative gate withdrawal branch | `livestockSaleGate:400-416`, codes `WITHDRAWAL_ACTIVE`/`COHORT_MIXED_WITHDRAWAL` (`livestock-sale-gate.ts:52-54`) | source-verified | pass |
| Cap divergence / no gate field | `applyCopperPoisoning:681-786` (`capped` `:723,:786`); gate withdrawal branch has no `attributionCapped` | source-verified | MN-01 (Medium) |

## Complete trace

- **Public tools:** all sale outlets (`cull_livestock`, `sell_product`, `send_to_processing`, `manage_livestock action=sell|auction|processor_delivery`, `process_livestock`).
- **Registration / availability predicate:** `livestockToolEntries:81`, `marketsToolEntries:223`; `availableToolsForState:715`.
- **Handler → engine:** `withdrawalTicksRemaining:66` → `saleGateForHerd` → `livestockSaleGate`.
- **Scheduler / Night caller:** Night withdrawal clock.
- **Persisted state / invariants:** treatment/withdrawal records; `assertLivestock`.
- **Observation / alert:** herd-level vs cohort/individual withdrawal codes; enabling tool.
- **Ledger / NAV:** rejection non-destructive; no posting.
- **Repeatability:** release after withdrawal expiry.

**MN-01 (Medium):** document divergence in read tools and, if parity is intended, stamp group treatment in both detail tiers or return `attributionCapped` in the gate result. Positive: both detail levels report the same withdrawal scope for one dose. Negative: a capped flock in realism detail still shows mixed withdrawal when expected.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) MN-01 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.
