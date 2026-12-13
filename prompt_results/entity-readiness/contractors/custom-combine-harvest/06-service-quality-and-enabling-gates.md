# Stage 6 - Quality of service and enabling-tool gates

**Claim under test:** hiring a combine does not bypass harvest quality; header compatibility, combine setting windows, moisture and grade checks stay live for the synthetic harvest; the observation names the next enabling tool when the stand is not mature; and no caller quality label can declare a perfect harvest.

## Verdict: Partially functional

Header and setting gates are live on the immediate path, and no caller label can bypass settlement. But the booked Night path does not carry the combine flag, the chosen header or the grain-handling catalog, so moisture/loss/dockage math is skipped (`CH-01`). The bare `header` alias is also outside the schema (`CH-07`).

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Named header must cover crop | `src/farmbench/tools/registry/machinery/hire-contractor.ts:863-910`; `headerCoversCrop` in `src/farmbench/engine/machinery.ts` | source-verified | Pass - `IMPLEMENT_INCOMPATIBLE` with `configure_machine` |
| Scoped header fallback | `src/farmbench/tools/registry/machinery/hire-contractor.ts:873-883` | source-verified | Pass |
| Combine settings captured | `src/farmbench/tools/registry/machinery/hire-contractor.ts:911-950` (`cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`, `sieveOpeningMm`) | source-verified | Pass on immediate path |
| Combine loss math honours the flag | `src/farmbench/engine/crop-completion-harvest.ts:798-846` | source-verified | Pass when `contractorCombine: true` |
| Booked path sets `contractorCombine` | `src/farmbench/engine/coop-system.ts:835-841` | source-verified | Fail (`CH-01`) |
| Booked path supplies grain handling | `src/farmbench/engine/coop-system.ts:842-849`; `src/farmbench/engine/labor-system.ts:456-475` | source-verified | Fail (`CH-01`) |
| Moisture without profile | `src/farmbench/engine/crop-completion.ts:634-660` returns `null` when no handling class matches | source-verified | Consequence - moisture-coupled loss 0 (`crop-completion-harvest.ts:576-602`) |
| Immature stand names next tool | `src/farmbench/tools/registry/machinery/hire-contractor.ts:839-845`; booked notice `src/farmbench/engine/coop-system.ts:903-914`; alert map `src/farmbench/engine/observe-alerts.ts:3813` | source-verified | Pass |
| Caller cannot declare quality | Handler reads numeric settings and header only; the `grade` argument is written to the booking spec (`hire-contractor.ts:380-387,656-657`) and never reaches harvest settlement | source-verified | Pass |
| Hired operation faces the same loss math as owned | immediate yes; booked no | source-verified | Fail (`CH-01`) |

## Trace

- **Public tool/action.** `hire_contractor` (immediate) and the Night settlement of a booked window.
- **Registration and availability.** As stage 1.
- **Handler.** Immediate header/settings/effect; booked writes spec terms only.
- **Engine mutation.** `applyHarvestCompletion` computes moisture, shatter, combine loss, dockage, grade and lot quality.
- **Scheduler/Night caller.** `settleDueContractorBookings` -> `contractorBookingFieldEffect`.
- **Persisted state and invariants.** Lot `moisturePct` is the settled moisture (`crop-completion-harvest.ts:1329`); a booked harvest stores `null`.
- **Observation and alerts.** Maturity notices and enabling tool as above.
- **Ledger/NAV.** The charge does not depend on quality.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `CH-01` (High) and `CH-07` (Low): see [findings-and-fixes.md](findings-and-fixes.md).
