# Stage 1 - Identity and profile

**Verdict: Fully functional.**
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Is the digester a manure-to-energy facility with the published head gate, capital, flat annual revenue and byproduct constants, exposed from state?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Public tool/action | `build_digester` (133), `settle_biogas_revenue` (134), `apply_digestate` (135), `get_enterprise_status` (136), `retire_enterprise` (137) in `src/farmbench/tools/registry/diversification.ts:322-420`, `:421-558`, `:641-725`. |
| Schema | Generated fallbacks (no hand-written schema); no amount, head or price argument is described as authoritative; `retire_enterprise` has a hand-written closed schema with `target`/aliases. |
| Availability | No `available` predicate or domain prerequisite; phase `M/A/E` for mutations, `*` for status. |
| Constants | `DIGESTER_MIN_HEAD = 100` (`src/farmbench/engine/diversified-enterprises.ts:262`), `DIGESTER_CAPITAL_CENTS = 2_000_000` (`:287`), `DIGESTER_ANNUAL_REVENUE_CENTS = 1_000_000` (`:288`), `BIOGAS_REVENUE_IS_FLAT = true` (`:301`), `DIGESTATE_PRODUCT_ID = 'digestate'`, `DIGESTATE_KG_PER_HEAD_PER_SEASON = 10`, `DIGESTATE_VALUE_CENTS_PER_KG = 2`, `DIGESTATE_HANDLING_COST_CENTS_PER_KG = 1` (`:291-294`). |
| Persisted state | `DigesterState` on `extendedSystems.diversified.digesters` (`:240-248`), same-id `structures[]` record, digestate `inventory` lots. |
| Observation | `get_enterprise_status.digesterStatus`: `installed`, `digesterId`, `herdHead`, `requiredHead`, `headShortfall`, `gateMet`, `flatRevenue`, `annualRevenueCents`, `decommissionLiabilityCents`, `condition`, `settlementDueDay`, `lastSettledYearIndex`, `digestateLots[]`, `enablingTool` (`diversification.ts:505-543`). |
| Ledger / NAV | Capital `equipment`/`cash`; structure 60% of capital; 10% payable; digestate inventory and biogas income post through the ledger. |
| Exact symbols | `DIGESTER_MIN_HEAD`, `DIGESTER_CAPITAL_CENTS`, `DIGESTER_ANNUAL_REVENUE_CENTS`, `BIOGAS_REVENUE_IS_FLAT`, `DIGESTATE_*`. |

## Trace

1. `build_digester` has no caller economics: the engine reads its own constants (`:1110-1132`).
2. `settle_biogas_revenue` pays `digester.annualRevenueCents` from the persisted record, not a literal (`:1243-1247`).
3. `apply_digestate` reads the persisted digestate lot and field state.
4. `get_enterprise_status` derives every number from the digester record, herd totals, structure condition and inventory.

## What holds

- All published constants are exported and used, not duplicated in the tool layer.
- Status is state-derived (head gate, condition, due day, lots, enabling tool).
- The record is bounded (one digester today; the invariant caps the collection).

## Gaps

- `digesterStatus.settlementDueDay: 365` is a literal label, not a state-derived deadline (no enforcement anywhere) - folded into EN-BG-05.
- `annualRevenueCents` falls back to the catalog constant when no digester exists, which is honest for a quote but could be mistaken for a live contract - minor, not ranked.

## Finding links

EN-BG-05 (Low).
