# Stage 7: Profit — input bulk-buyer farmer

## Stage verdict

Not verifiable from source (no fixed-seed 365-day persona run).

## Scope

Compare bulk, just-in-time, shocked and overbought strategies through input consumption, work completion, crop sale gates, cash, inventory and NAV.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Quote/discount/cost values published | source-verified |
| Reachable | Purchase paths live | source-verified |
| Executed | Cash/inventory postings wired | source-verified |
| Effective | Consumption/work completion consume persisted stock | source-verified |
| Observable | Stock/tank/quotes disclosed | source-verified |
| Settled | `postLedgerEntry`, `computeDetailedNav`, invariants live | source-verified |
| Repeatable | No purchase-timing lens | source-verified / not re-probed |

## Positive path (proposed, not executed)

A bulk-timing arm shows a positive NAV delta over just-in-time on a profitable fixed seed with shocks enabled.

## Negative / guard path

**IB-01/IB-02** remove both the timing signal and the holding cost, so the persona edge cannot be measured; **IB-06** leaves no counterfactual. Reference baseline is **committed-artifact** only.

## Exact source citations

- src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeDetailedNav
- src/farmbench/engine/state/invariants.ts#assertStateInvariants; src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState
- docs/reference/scripted-year-baseline.json (committed-artifact)

## Evidence labels

Wiring **source-verified**; economics **not verifiable**; no **runtime-probed** claim.
