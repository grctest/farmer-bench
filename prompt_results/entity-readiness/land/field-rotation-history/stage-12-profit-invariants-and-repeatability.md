# Stage 12 — Profit, invariants and repeatability

**Stage verdict:** Technical support partial; economics not established (**source-verified** structure, **not re-probed** runtime).

| Claim | Source | Evidence |
| --- | --- | --- |
| Rotation quality is a priced stand factor | `agronomy.ts:1503-1506` | source-verified |
| Continuous-corn penalty / legume credit reach next stand | `rotationAcceptance` + `legumeNCreditForCrop` live | source-verified |
| Four-season bound drops oldest entry | `.slice(-4)` at each write | source-verified |
| Second-season persistence through tick/year boundary | inferred from persisted `FieldState`; not probed | not re-probed |
| Fixed-seed 365-day terminal state / entity profitability | no authorized probe | **Not verifiable** |

**Trace:** rotation → quality → yield → lot → sale → ledger → NAV → year boundary. Technical support exists for the field-level loop; per-zone penalties are inert (F-04). No fixed-seed run was executed, so no profit number or "no harness fault" claim is made. Generic reference profitability is not evidence of this entity's economics.

**Findings:** [F-04](../findings-and-fixes.md), [F-06](../findings-and-fixes.md).
