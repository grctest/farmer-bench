# Stage 5 — Settlement

**Verdict:** Partially functional (settlement itself correct; shared-cost allocation absent). Each enterprise's output mints and settles once and `computeNav` counts every asset bucket once, but a shared asset use is not split across the three enterprises.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| One NAV per bucket | `src/farmbench/engine/scoring.ts#computeNav:757`, haircut table `:767-797` | source-verified | pass |
| Per-enterprise asset buckets | `FORCED_LIQUIDATION_HAIRCUTS` keys `livestock`, `apiary`, `perennial`, `landEnterprise` | source-verified | pass |
| No land-enterprise double count | `landEnterprise` settled at par, excluded from asset total (committed-artifact) | committed-artifact | pass |
| Shared cost allocated once per enterprise | no per-enterprise cost-allocation caller | source-verified | **F105-01** |

## Complete trace

- **Exposed:** NAV/ledger reads provider-visible; settlement tools one entry each.
- **Reachable:** sale/settlement handlers derive price from state lots, not caller labels.
- **Executed:** graded lots settle once (`crop-completion-harvest.ts`), apiary fee once (`bees.ts`), shared costs once at farm level.
- **Effective:** settlement consumes persisted truth; every bucket enters NAV once.
- **Observable/recoverable:** `get_nav_breakdown`, `get_observation` disclose bucket values.
- **Settled/durable:** invariants bound/reconcile assets across tick/year boundary.
- **Repeatable/economical:** second cycle posts a second (not duplicate) settlement; economic viability not re-probed.
- **Finding link:** F105-01.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `capacityResourcesForState`, `generatorBurnForNight`, `ancillaryIncomeCents`, `computeNav`. Historical stage analysis above is retained.
