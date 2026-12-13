# Stage 2 - Preapproval (`eqip`)

Whether the practice must be approved before work begins and whether a
retroactive application fails with a specific code. Evidence setup: seed 42,
ruleset `standard`, opening scenario "standard diversified farm", horizon
365 days; **no runtime probe**.

## Evidence matrix

| Trace item | Value | Exact source symbol | Evidence class |
|---|---|---|---|
| Preapproval tool | `apply_eqip_preapproval` (`programs`, `M/A/E`) | `registry/programs.ts:1402-1507` | source-verified |
| Preapproval key | `eqip_preapproval:<year>:<field>:<practice>` (no day) | `registry/programs.ts:213-219` | source-verified |
| Duplicate preapproval | `ALREADY_PREAPPROVED` | `registry/programs.ts:1449-1467` | source-verified |
| Conservation at preapproval | rejected on any `crp_planting` violation | `registry/programs.ts:1468-1478` | source-verified |
| Stacking at preapproval | `eqipSiblings` + `programStackingAllowed` | `registry/programs.ts:1479-1485` | source-verified |
| Practice validation at preapproval | none beyond non-empty string | `registry/programs.ts:1432-1442` | source-verified |
| Work-order ordering at preapproval | **not checked** | `registry/programs.ts:1402-1507` | source-verified |
| Retroactive guard at claim | `PRACTICE_BEFORE_APPROVAL` only when completed work exists **and** no preapproval exists | `registry/programs.ts:897-909` | source-verified |
| No-preapproval claim | `VALIDATION_ERROR` with `enablingTool: apply_eqip_preapproval` | `registry/programs.ts:910-922` | source-verified |
| Practice inference | a unique preapproved practice is used when `practice` is omitted | `registry/programs.ts:808-818`, `:269-289` | source-verified |
| Work or cost requirement | completed work orders or a recorded practice cost required | `registry/programs.ts:923-939` | source-verified |

## Trace

The preapproval marker is state-bound but has no time component and the preapproval tool never inspects existing work orders. The claim-side guard only compares "has completed work" with "has any preapproval", not their order. An agent can therefore:

1. complete a work order on the field (any operation),
2. call `apply_eqip_preapproval` afterwards,
3. claim EQIP successfully.

The documented "practice must be approved before work begins" gate is bypassed by sequencing (EQ-03, High). The specific `PRACTICE_BEFORE_APPROVAL` code is reachable only if the agent applies before ever requesting preapproval.

Preapproval also accepts any practice string and never expires within the year (the key is year-scoped).

## Gate classification

- **Reachable: pass** - field plus practice plus a completed work order or cost.
- **Executed: pass** - preapproval persists and the claim reads it.
- **Effective: partial** - ordering is not enforced.
- **Observable: pass** - specific codes name the enabling tool.
