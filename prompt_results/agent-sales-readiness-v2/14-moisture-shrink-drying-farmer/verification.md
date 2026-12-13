# Verification notes

## Scope and method

- Workspace: `/workspace/farmer-bench` only.
- Source-only audit: code read from `src/farmbench/**`, design intent from the non-test `lat.md` docs (`crops.md`, `catalog-domains.md`, `enterprise-economics.md`, `marketing-channels.md`) and `README.md`.
- **No runtime probes were run** (rerun rules): no dispatcher, no app, no full test suite, no check chain, no live model provider. Every statement about runtime behaviour is marked *not re-probed*; findings rest on file/symbol evidence and live-caller chains.

## Evidence index

| Claim | Evidence |
| --- | --- |
| Shrink reduces paid bushels and drying fee reduces cash | `src/farmbench/engine/markets.ts#sellSpotLot` lines 1039-1091 |
| Elevator settlement reconciles ticket to cash | `src/farmbench/tools/registry/logistics.ts` lines 1971-2015 |
| Drying fee literal 8 | `src/farmbench/tools/registry/logistics.ts:1655` |
| Catalog fee bands | `src/farmbench/catalog/data/grain-handling.json` |
| `moistureDiscountCents` preview-only | `harvest.ts:1031`, `observe-views.ts:898`, `logistics.ts:1899`, `observability.ts:1973` |
| `drydownMoisture` preview-only | `harvest.ts:1036` |
| Drying regrades | `drying.ts:856`, `storage.ts:1312`, `crop-quality.ts#grainGradeAfterDrying` |
| Ranking omits shrink | `elevator.ts#elevatorBuyerAlternatives` lines 656-675 |

## Environment limitations

None encountered - the workspace mount was readable for every path this audit needed. No path was skipped for I/O errors.

## Not done (by rule)

- No `lat check` and no lat.md edits: the rerun rules forbid modifying `lat.md/`; the normal repo checklist is superseded by RULES.md for this batch.
- No fixed-seed 365-day run: the prompt asks for a `--seed 1` dispatcher probe, but the rerun rules forbid dispatcher probes. Stage 7 is therefore a source-level comparison only.
