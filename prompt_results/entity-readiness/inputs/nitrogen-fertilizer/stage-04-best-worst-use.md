# Stage 04 — Best and worst use (nitrogen fertilizer)

**Intent.** Correct rate/timing improves the intended variable; over-application/out-of-window produces observable penalties.

| Gate | Current source | Result |
|---|---|---|
| Good use | planned prescription or valid rate; split stages rewarded via `splitNitrogenEfficacy`; incorporation via `ureaIncorporationEfficacy` | Pass |
| Bad use | `TOP_DRESS_CUTOFF` (registry-work-orders.ts 1011-1039) rejects late top-dress; acidification of soil pH from heavy N (`crop-operations.ts` 277+); nutrient leaching/loss in `soil.ts` | Pass |
| Expiry bypass | `expiredOverride:true` clears the block | F-I1 |
| Rate ceiling | no published maximum | F-I2 |

**Evidence matrix:** cut-off gate [source-verified Pass]; efficacy reward [source-verified Pass]; acidification/leaching [source-verified Pass]; expiry override [source-verified F-I1]; no ceiling [source-verified F-I2].

**Findings:** F-I1 (High), F-I2 (Medium). **Regression:** + correct split/incorporated application -> higher sufficiency; - late top-dress/expired-stock claim/over-rate handled with specific code.
