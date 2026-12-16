# Stage 4: Single grade gate

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Every grain outlet is a registered markets/logistics tool | `lat.md/tool-catalog.md` |
| Reachable | A real lot with persisted quality | `lat.md/crop-operations.md#Hauling and storage` |
| Executed | `effectiveGradeForLot` is called by spot, market channels, hauling and quote paths | `src/farmbench/engine/markets.ts:865`, `:1037`; `src/farmbench/tools/registry/market-channels.ts:187`; `src/farmbench/tools/registry/logistics.ts:1741`; `src/farmbench/tools/registry/markets.ts:801` |
| Effective | Sample grade forces the engine quote and cannot be relabelled upward | `src/farmbench/engine/markets.ts:1037` |
| Observable | Grade is returned in the tool data | same |
| Settled | Outlets price the effective grade | same |
| Repeatable | Pure over the persisted lot | same |

## Trace and notes

- **F-01 (High):** `settle_specialty_contract` (`src/farmbench/tools/registry/markets-specialty.ts:811-1153`) does not call `effectiveGradeForLot` and does not call `lotGradeHoldQuarantineBlock`. It calls only `assertLotSaleable`, which checks unit and severe moisture (`src/farmbench/engine/elevator.ts:446-504`), and for flowers it compares the raw `lot.grade` (`markets-specialty.ts:1123-1145`). A `sample` or held lot can therefore settle through this outlet when the shared gate would refuse or downgrade it. The prompt's F1.
- The other four cited outlets do route through the single grade authority, so the failure is localised to the specialty path.
- `assertLotSaleable` does reject ornamental lots for the elevator, but the specialty handler deliberately lets flower lots continue (`markets-specialty.ts:939-950`).

Findings: F-01.
