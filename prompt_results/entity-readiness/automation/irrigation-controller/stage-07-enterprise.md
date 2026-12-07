# Stage 7 - Interaction with the enterprise it serves

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Control Night | no field -> `field_missing`; no pivot -> `AUTOMATION_NO_PIVOT`; no asset -> advisory; state unchanged | source-verified |
| Downstream read | `pivotUniformityPct` is read at irrigation settlement; the work order's mm reaches field soil water when executed | source-verified |
| Water rights / well capacity | the irrigate operation's water budget is enforced by the water subsystem, which the order passes through | source-verified (design) |
| Silent disservice | an unactivated order is visible with the activation hint; the tuning note is explicit | source-verified |

## Findings

None new beyond IR-F01.
