# Stage 11 — Zonal settlement and NAV

Entity: **field zones** (`field state`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Partially functional**. Stage-specific findings: F-05.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | zoneCropValues values zone stands in scoring without double count | `engine/realism/zone-nav.ts#zoneCropValues; scoring.ts#cropAssetValues` | source-verified | PASS |
| 2 | computeDetailedNav exposes zoneLines | `engine/scoring.ts#computeDetailedNav` | source-verified | PASS |
| 3 | rollupZoneScalars/fieldZonesYieldFactor reach the field lot | `engine/field-zones.ts#fieldZonesYieldFactor/#rollupZoneScalars` | source-verified | FAIL — only in caller-free describeFieldZones |
| 4 | Standard absent zone keys stay bit-identical | `engine/realism/zone-nav.ts#zoneCropValues; README.md#14` | source-verified | PASS (source contract) |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: get_field_status/computeNav read paths expose zone lines.
2. Schema: read-only zone aliases.
3. Availability: realism_v1 zone stands only; standard falls back to field stand.
4. Handler: no zone sale tool; settlement uses field/lot handlers.
5. Engine mutation: zone stands valued, not separately sold.
6. Scheduler/Night: crop value recomputed on NAV reads.
7. Observation: computeDetailedNav zoneLines observable through observability tools.
8. Ledger/NAV: zoneCropValues returns null for zone-less fields so standard NAV is unchanged.
9. Invariants: no zone-specific NAV invariant.

## Entity-specific notes

Field-zones note: zoneCropValues live in NAV; no double count (source-verified).
Zone NAV is real and additive; zone-scalar rollups cited in the prompt are caller-free.

## Stage findings

- **F-05** (High) — Zone builders and createFieldZones are absent or caller-free

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.
