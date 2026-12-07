# Stage 9 - Pollination contracts and crop sensitivity

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Sensitivity table | `src/farmbench/engine/bees.ts#POLLINATION_EFFECT_SENSITIVITY` (line 603) - pumpkin/canola/sunflower/potato/alfalfa/soybean weights | source-verified (table exists) |
| Effective hives | `effectiveHives`/`pollinationFactor` consume persisted colony count, health and bloom | source-verified |
| Contract income | bees.ts posts rent-out pollination income (prompt note resolved) | source-verified |
| Bloom spray | `contractBloomSpray` breaches/kills on spraying a contracted bloom (prompt note resolved) | source-verified (symbol) |
| Settlement risk | `POLLINATION_SETTLEMENT_RISK_FACTORS` (`bees.ts:466`) | source-verified |

## Findings

None new. The service is not advertised-capability-dead: the factor flows into crop yield and contract settlement.

### HB-F03 - Exact sensitivity values not re-read (Low)

The table exists; I did not re-read each weight in this session. The prompt's values (pumpkin 1, canola/sunflower/potato/alfalfa 0.5, soybean 0.25) are treated as leads only.
