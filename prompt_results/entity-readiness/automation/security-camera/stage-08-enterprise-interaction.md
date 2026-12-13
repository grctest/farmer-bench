# Stage 8 - Interaction with the enterprise it serves

**Verdict: Partially functional.** The deterrence seam is real and consumed by theft settlement; the rule/wear coupling is partial.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Control Night, no asset | Pass | source-verified | no effect; with a rule only the advisory notice (`automation.ts:694-711`) |
| Control Night, no power | Pass | source-verified | power gate prevents execution (713-728); camera not counted as powered (`automation-assets.ts:333-340`) |
| Control Night, no rule | Pass | source-verified | deterrence still reads the asset (by design), but the asset does not wear (SC-M6) |
| Named downstream read | Pass | source-verified | `finance/transfers-night.ts:211` multiplies the theft loss by `theftDeterrenceFactor(next)`; status reads at `operations.ts:820-825` and `farm-security.ts#securityStatusView` (511-550) |
| Multipliers and clamp | Pass | source-verified | camera 0.25, controls by coverage x condition, patrol 0.9, exposure factor, clamp 0.05..1 (`farm-security.ts:469-509`) |
| Failed/unpowered camera not silently relied on | Pass | source-verified | factor returns to 1 (no camera) and status reports `powered`/`conditionPct` (`farm-security.ts:543-548`)

## Trace

Theft Night: event severity -> base loss -> `theftDeterrenceFactor` (camera share x controls x patrol x exposure, clamped) -> realized debit capped at cash (`transfers-night.ts:211`). The camera's contribution is state-derived from assets and power, not from a caller flag.
