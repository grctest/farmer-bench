# Stage 1 — Identity, catalog and discovery

**Verdict: Fully functional (with LAND-A state-persistence caveat).** Evidence: source-verified. Persona: seed `1`, standard ruleset/opening, 365-day horizon; runtime not re-probed.

## Complete trace

| Gate | Public tool / action | Registration & availability | Handler → engine mutation | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Exposed | `get_field_status`, `get_land_auctions` | `observability.ts#getFieldStatus` order 1.5, domain `observe`, phase `*`; `land-auctions.ts` order 106, domain `leases`, phase `*` | read-only handlers | none | see below | none | `tools/registry/observability.ts:495–519`; `tools/registry/land-auctions.ts:120–294` | source-verified |
| Reachable | catalog reads | `'*'` phase; no domain prerequisite; `availableToolsForState` keeps phase-`*` reads in every window | `context.catalog.parcels.parcels.find(...)` | none | published in any phase | none | `tool-domains.md#Registry groups`; `tools/registry.ts#availableToolsForState` | source-verified |
| Executed | `parseParcelCatalog` | `catalog/parcels.ts` loader | `loadParcelCatalog` reads `./data/parcels.json` via `Bun.file(...).json()` then `parseParcelCatalog` validates TypeBox schema + unique ids + starting-lease acres | catalog object; no farm state | — | — | `catalog/parcels.ts:105–155` | source-verified |
| Effective | identity/price/soil | — | parcel row is the authority for acres/soil/price/feature | `crp_ready_strip_35`: 35 ac, `soil_class C`, `features:["program_eligible"]`, `purchase_price_cents_per_acre:180000`, `starting_lease:false`, provenance `estimate/low` | `get_field_status` emits `soilClass` from `field.soilClass`, `programEligible` from catalog features; `get_land_auctions` emits `soilClass`, `parcelFeatures`, `programEligible`, engine reserve | price/soil are state-derived, not caller labels | `catalog/data/parcels.json:52–61`; `observability.ts:600,612–614`; `land-auctions.ts:234–245` | source-verified |
| Observable | discovery | — | — | — | `programEligible: true`, `soilClass: 'C'`, `parcelFeatures:['program_eligible']`, `engineReserveCentsPerAcre`, `windowCode`, `daysUntilClose` | — | `land-auctions.ts:229–271`; `observability.ts:536–615` | source-verified |
| Settled/durable | — | — | no mutation | `LandParcelState` carries `acres`, `soilClass`, `tenure`, `annualRentCents`, `marketValueCents?`, `mortgageBalanceCents?` — **no features** | — | — | `engine/state/land-state.ts:14–25` | source-verified |
| Repeatable | — | — | catalog load is deterministic and id-validated | duplicate id throws at load | — | — | `catalog/parcels.ts:119–154` | source-verified |

## Evidence matrix

| Claim | Source | Class | Verdict |
|---|---|---|---|
| `parseParcelCatalog` loads `parcels.json` and validates `crp_ready_strip_35` | `catalog/parcels.ts:105–155` + `data/parcels.json:52–61` | source-verified | Pass |
| Exactly one registry entry; no duplicate/shadow | unique-id check throws on duplicate (`parcels.ts:123–125`); `TOOL_BY_NAME` throws on duplicate tool registration (`tools.md#Tool registry`) | source-verified | Pass |
| 35 acres, soil class C, 180,000¢/acre, `program_eligible` | `parcels.json:53–59` | source-verified | Pass |
| `LandParcelState` carries acres/soilClass/tenure/annualRentCents/marketValueCents/mortgageBalanceCents | `land-state.ts:17–25` | source-verified | Pass (features absent — LAND-A) |
| `get_field_status` exposes program-eligibility flag | `observability.ts:540,601–615` | source-verified | Pass |
| `get_land_auctions` exposes program-eligibility flag and conservation use | `land-auctions.ts:234–245` (feature flag); conservation use via `get_programs` (`observe.ts:1375–1407`) | source-verified | Pass (split across tools) |
| Every price and soil class is state-derived, not a caller label | `observability.ts:600` uses `field.soilClass`; `land-auctions.ts:179` uses `parcel.soil_class`/price | source-verified | Pass |

## Findings

- **LAND-A/L-02 (Medium)** — the catalog/state parity gap: `LandParcelState` has no `features` and acquisition fields omit `parcelFeatures`, so engine truth loses `program_eligible` even though reads fall back to the catalog. Exact fix + regressions in `findings-and-fixes.md`.

## Resolved since prior audit

- `parseParcelCatalog` uniqueness/starting-acre guards and the published `program_eligible` schema literal are present — no catalog defect to re-report.
