# Stage 09 - Interaction with the crop enterprise

**Stage question:** Does a `plant` order reach persisted stand across the full 12.2 m swath with population, depth and history; does an uncalibrated planter change stands; are the factory options real and require `plant`; does the heavier 4,500 kg implement feed compaction on every acre?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Stand/population/quality written | `src/farmbench/engine/crop-completion.ts` (882-965) | source-verified | Confirmed |
| Calibration changes stand | same (911-941) | source-verified | Confirmed |
| `precision_seed_meter` effect | same (947-965) | source-verified | Confirmed |
| Options require `plant` | `src/farmbench/engine/machinery.ts#MACHINE_FACTORY_OPTIONS` (1126-1140) | source-verified | Confirmed |
| Heavier implement feeds compaction | `equipment.json` `implement_weight_kg: 4500`; `crop-operations.ts#machinePhysicsForOrder` (389-445); `crop-completion.ts` line 1187 | source-verified | Confirmed |
| `no_till_coulter` inert | only weight/price; not read in `crop-completion.ts` | source-verified | Gap |

## Trace

`plant` -> completion -> stand; configure -> options + weight -> `compactionUplift`.

## Source-verified specifics and gaps

- The heavier 4,500 kg implement feeds a larger compaction uplift than the 8-row unit's 2,800 kg (source-verified).
- `no_till_coulter` again has no no-till effect (P16-02).
