# Verification — The flower value-added farmer (bouquets, wreaths, dried stems)

Audit control: seed **1** (recorded, **not executed**); ruleset **`standard`** (default, `README.md:13`; `realism_v1` is opt-in for zones, `README.md:14`); opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); opening state is the canonical `buildStartingState` with farm/machinery/storage domains active (`src/farmbench/engine/active-domains.ts:10-27`); horizon **365 days / 1460 ticks**. No fixed-seed dispatcher probe was run (no operator authorization): every runtime claim is **not runtime-probed**. Economic viability is reported separately from technical support and is **not verifiable** from source-only evidence in this audit.

## Evidence labels actually used

- **source-verified** — symbol read and traced in the current working tree during this audit.
- **committed-artifact** — dated repository artifact read (`README.md:3` reference-year figures, `CHANGELOG.md:7` flower-enterprise entry).
- **historical** — prior `agent-readiness-v6` report used only as a lead, never as current status.
- **runtime-probed** — **none**. No dispatcher probe, CLI run, `bun test`, check chain or model provider was run.

## Claim verification

| Claim | Label | Basis |
|---|---|---|
| Bouquet/wreath/dried lines exist | source-verified | value-added-processing.ts:141-190 |
| Flower bunch → kg conversion | source-verified | value-added-processing.ts:257-270 |
| One-time spoilage haircut | source-verified | value-added-processing.ts:283,824-878 |
| Finished-good sale gate blocks spoiled lots | source-verified | value-added-processing.ts:417; market-channels.ts:625 |
| Packaging state | absent | no packaging field in value-added-processing.ts |
| Persona profit | not runtime-probed | no dispatcher run |
| Published reference profitability | committed-artifact | README.md:3 |
| Old audit finding set | historical | superseded by current source |

## Stage coverage

1. Orientation — stage document with evidence matrix written.
2. Raw stem supply — stage document with evidence matrix written.
3. Capital lines — stage document with evidence matrix written.
4. Bouquet/wreath/dry batching — stage document with evidence matrix written.
5. Shelf life and packaging — stage document with evidence matrix written.
6. Value-added sales — stage document with evidence matrix written.
7. Spoilage and lineage — stage document with evidence matrix written.
8. Profit and repeatability — stage document with evidence matrix written.

## Not proven by this audit

No claim of runtime success, dispatcher path completion, 365-day terminal state, persona profitability, grade-price realization under a fixed seed, or year-boundary survival is made. Source-derived arithmetic (for example, catalog cut-window and GDD relationships) can show tightness or absence of a symbol but cannot establish that a dispatcher call succeeds.

## No modifications

No source, test, config, `lat.md/`, benchmark golden/reference artifact or other audit folder was modified. Deliverables were written only to this scenario folder.
