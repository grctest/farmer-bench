# Stage 02 — Site and soil: best and worst ground (`sunflower_flowers`)

## Stage question
Do soil texture, pH, trafficability, compaction, stones, drainage and rotation history reach the `sunflower_flowers` decision path and get shown before the agent commits? Is the shared Sclerotinia seam with `sunflower`/`dry_bean` enforced, and can the agent see an option to arrange a hive near the field?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | Pass | source-verified | field status, soil reads |
| Reachable | Pass | source-verified | |
| Executed | Pass | source-verified | trafficability gate |
| Effective | Partial | source-verified | rotation haircut applied; pressure not published |
| Observable & recoverable | Pass (partial) | source-verified | rotation pressure shown; sclerotinia band not |
| Settled & durable | Pass | source-verified | soil persists |
| Repeatable & economical | n/a | — | stage 13 |

## Evidence matrix

| Claim | Exact location | Class | Verdict |
|-------|----------------|-------|---------|
| Trafficability gates harvest | `src/farmbench/tools/registry-work-order-harvest.ts:293-297` | source-verified | true |
| Shared Sclerotinia host group includes sunflower_flowers | `src/farmbench/engine/crop-quality.ts:1624-1629` | source-verified | true |
| Rotation pressure applied to quality | `crop-quality.ts:672` | source-verified | true |
| Rotation pressure published | `src/farmbench/tools/registry/observability.ts:656-663` | source-verified | true |
| Sclerotinia band published only for dry_bean | `observability.ts:664-672` | source-verified | gap (Medium, OS-SCL-01) |
| Apiary/hive arrangement seam exists | `src/farmbench/engine/bees.ts` (pollination contracts), hive requirement `:650` | source-verified | true |
| Water-stress Ky at flowering | `src/farmbench/engine/yield.ts:216,285-289` | source-verified | true |

## End-to-end trace
`get_field_status` → soil/trafficability/rotation reads → `rotationPathogenPressure` (shared sclerotinia). Harvest → trafficability gate. Hive: apiary booking/contract → `pollinationFactor` at bloom.

## Source-verified specifics
- A preceding `sunflower`, `sunflower_flowers`, `dry_bean` or `cut_flowers` raises pressure for the next susceptible crop via one host group.
- `sunflower_flowers` gets its own Ky band (1.25 at flowering), not the oilseed band.

## Gaps
- OS-SCL-01: publish `sclerotiniaPressure` for all host-group ids, not just `dry_bean`.
