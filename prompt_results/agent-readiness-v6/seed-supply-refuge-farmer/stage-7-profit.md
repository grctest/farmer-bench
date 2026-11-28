# Stage 7: Profit — seed-supply and refuge farmer

## Stage verdict

Not verifiable from source (no fixed-seed 365-day persona run).

## Scope

Compare early, late, short, cancelled and compliant orders through planting completion, harvest, crop sale gates, prepaid/inventory value, cash and NAV.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Prepaid/inventory values published | source-verified |
| Reachable | Ordering/planting paths live | source-verified |
| Executed | Posting and one-time seed consumption wired | source-verified |
| Effective | Planting completion and sale gates consume persisted inventory | source-verified |
| Observable | Stock/order state disclosed | source-verified |
| Settled | `postLedgerEntry`, `scoreFarmRun`, invariants live | source-verified |
| Repeatable | No seed-security lens | source-verified / not re-probed |

## Positive path (proposed, not executed)

An early compliant-order arm shows a positive planting/NAV delta over a late-or-short control on a profitable seed.

## Negative / guard path

**M-64-1/M-64-3** remove shock exposure and the refuge gate from standard play; **L-64-4** leaves economics unmeasured. Reference baseline is **committed-artifact** only.

## Exact source citations

- src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#scoreFarmRun
- src/farmbench/engine/state/invariants.ts#assertStateInvariants; src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState
- docs/reference/scripted-year-baseline.json (committed-artifact)

## Evidence labels

Wiring **source-verified**; economics **not verifiable**; no **runtime-probed** claim.
