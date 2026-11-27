# Verification — The flower-zone specialist farmer (per-zone cuts and lot integrity)

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

## Evidence labels actually used

- **source-verified** — symbol read and traced in the current working tree during this audit.
- **committed-artifact** — dated repository artifact read (`README.md:3` reference-year figures, `CHANGELOG.md:7` flower-enterprise entry).
- **historical** — prior `agent-readiness-v6` report used only as a lead, never as current status.
- **runtime-probed** — **none**. No dispatcher probe, CLI run, `bun test`, check chain or model provider was run.

## Claim verification

| Claim | Label | Basis |
|---|---|---|
| Zone flower cutting state per zone | source-verified | engine/crop-zones.ts:482-510,916-1070 |
| Shared readiness gate whole-field/zoned | source-verified | engine/phenology.ts:313; crop-zones.ts:652-668 |
| Zones require realism_v1 | committed-artifact | README.md:14 |
| No flower zone alert line | source-verified | engine/zone-observability.ts |
| Per-zone repeat parity at runtime | not runtime-probed | no realism_v1 dispatcher run |
| Published reference profitability | committed-artifact | README.md:3 |
| Old audit finding set | historical | superseded by current source |

## Stage coverage

1. Orientation — stage document with evidence matrix written.
2. Zone setup — stage document with evidence matrix written.
3. Per-zone planting — stage document with evidence matrix written.
4. Per-zone cut counts — stage document with evidence matrix written.
5. Units and quality per zone — stage document with evidence matrix written.
6. Lot IDs and no bushel fallback — stage document with evidence matrix written.
7. Repeat-cut parity — stage document with evidence matrix written.
8. Observation, durability, and profit — stage document with evidence matrix written.

## Not proven by this audit

No claim of runtime success, dispatcher path completion, 365-day terminal state, persona profitability, grade-price realization under a fixed seed, or year-boundary survival is made. Source-derived arithmetic (for example, catalog cut-window and GDD relationships) can show tightness or absence of a symbol but cannot establish that a dispatcher call succeeds.

## No modifications

No source, test, config, `lat.md/`, benchmark golden/reference artifact or other audit folder was modified. Deliverables were written only to this scenario folder.
