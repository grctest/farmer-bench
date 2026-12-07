# Stage 2 - Exposure

Does `rootFrostExposureLossPct` derive loss from the night's minimum temperature and whether the lot is protected?

## Verdict: Fully functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Zero when protected | returns 0 for `protectedClamp` | `src/farmbench/engine/crop-quality.ts:471-476` | source-verified |
| Zero when not freezing | returns 0 for `tMinC >= 0` or non-finite | `src/farmbench/engine/crop-quality.ts:475` | source-verified |
| Scales with cold | `-tMinC * 0.005` | `src/farmbench/engine/crop-quality.ts:476` | source-verified |
| Bounded | clamped to [0, 0.05] | `src/farmbench/engine/crop-quality.ts:476` | source-verified |
| Protection honored in bulk pass | skips `clampCondition === 'protected'` | `src/farmbench/engine/crop-quality.ts:498-500` | source-verified |
| Root lots only | `isRootWeightLot(productId, unit)` | `src/farmbench/engine/crop-quality.ts:496` | source-verified |

## Per-stage trace

- **Tool / schema:** pure engine function, no tool.
- **Registration / availability:** exported from `crop-quality.ts`; called by `applyRootFrostExposure`.
- **Handler:** `rootFrostExposureLossPct(tMinC, protectedClamp)`.
- **Engine mutation:** none itself; its return value is applied by Stage 3.
- **Scheduler / Night caller:** invoked inside the Night branch (`agronomy.ts:2146-2152`).
- **Persisted state / invariants:** output in [0, 0.05].
- **Observation / alert:** the computed percentage appears in the notice message.
- **Ledger / NAV:** none directly.

## Notes

The derivation is state-driven: a colder night loses more, a protected clamp loses nothing, and a non-root lot is untouched. The 5%/night cap means a -20 C night and a -10 C night both hit the cap; that is a deliberate bounded provisional curve, not a wiring bug.
