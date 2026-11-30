# Stage 4: Suppression — beneficial-insects-farmer

## Stage verdict

Partially functional (Medium M-61-1)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Suppression factor published in quality/field projection | source-verified |
| Reachable | Active release seam required | source-verified |
| Executed | `createAgronomySystem` calls `fieldPestQuality` with `fieldPestSuppression(...)` | source-verified |
| Effective | Strongest efficacy over crop-relevant guilds, exactly 1 with none; no active-pest narrowing | source-verified |
| Observable | Active releases and factor disclosed | source-verified |
| Settled | Quality feeds crop sale gates | source-verified |
| Repeatable | Year-aware active-window math | source-verified |

## Trace (source-verified)

Settlement calls `fieldPestSuppression(field, cropId, clock)` at `agronomy.ts:1148-1152`, which calls `cropRelevantBeneficialSuppression` with three arguments. The helper supports a 4th `activePestIds` narrowing (`beneficials.ts:324-335`) that no production caller supplies.

## Positive path

A release matched to an actively pressured guild improves `fieldPestQuality`, yield and sale eligibility.

## Negative / guard path

No release stays exactly 1; non-target guilds are excluded by `cropRelevantPestIds`. M-61-1: suppression may be reported for a crop-relevant guild with no active pressure.

## Exact source symbols

- `engine/agronomy.ts#fieldPestSuppression#fieldPestQuality#createAgronomySystem`
- `engine/beneficials.ts#cropRelevantBeneficialSuppression#beneficialSuppression#cropRelevantPestIds`

## Stage finding

**M-61-1 (Medium):** settlement omits active-pest narrowing.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`, `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`.
Changed files: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/observe-alerts.ts`. Historical stage analysis above is retained; no runtime probe was run.
