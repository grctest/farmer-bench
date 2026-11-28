# Stage 7: Profit — tile-drainage-farmer

## Stage verdict

Not verifiable from source (no fixed-seed 365-day persona run).

## Scope

Compare tiled, neglected, blocked-outlet and repaired fields through workable days, yield, crop sale gates, maintenance/repair cash, capital value and NAV.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Install/repair costs and drainage capital published | source-verified |
| Reachable | Cash/install/repair paths live | source-verified |
| Executed | Costs post and soil-water effects wired | source-verified |
| Effective | Workability/yield and NAV consume persisted drainage state | source-verified |
| Observable | Status/observation disclose drainage | source-verified |
| Settled | `postLedgerEntry`, `computeDetailedNav`, invariants live | source-verified |
| Repeatable | Bounded state; no measured season | source-verified / not re-probed |

## Positive path (proposed, not executed)

A tiled arm shows a positive workable-days/NAV delta over a neglected control on a profitable fixed seed.

## Negative / guard path

**M-63-1** leaves auto repairs incomplete; **M-63-2** leaves economics unmeasured. Reference baseline is **committed-artifact** only and seed 1 is unprofitable.

## Exact source citations

- src/farmbench/engine/ledger.ts#postLedgerEntry; src/farmbench/engine/scoring.ts#computeDetailedNav
- src/farmbench/engine/state/invariants.ts#assertStateInvariants; src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState
- docs/reference/scripted-year-baseline.json (committed-artifact)

## Evidence labels

Wiring **source-verified**; economics **not verifiable**; no **runtime-probed** claim.
