# Stage 5: Neutrality — beneficial-insects-farmer

## Stage verdict

Partially functional (Low L-61-2)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Field no-release factor exactly 1 | source-verified |
| Reachable | Expired releases filtered before cap | source-verified |
| Executed | Winter/year rollover drops expired records | source-verified |
| Effective | Greenhouse counter persists without decay | source-verified |
| Observable | Both factors disclosed | source-verified |
| Settled | No phantom suppression charged | source-verified |
| Repeatable | Field model replay-stable; greenhouse counter not | source-verified |

## Trace (source-verified)

Field releases expire on a bounded window and winter/year rollover; absent seams stay at factor 1. The greenhouse counter is a bare integer and never decays or resets at rollover (`greenhouse-climate.ts:454-470`).

## Positive path

An unscouted/untreated field and a fresh greenhouse both sit at factor 1.

## Negative / guard path

A greenhouse bought once suppresses disease indefinitely (L-61-2); fields with expired releases return to 1.

## Exact source symbols

- `engine/beneficials.ts#isActiveBeneficialRelease`
- `engine/greenhouse-climate.ts#advanceGreenhouseNight#releaseGreenhouseBeneficials`

## Stage finding

**L-61-2 (Low):** undated greenhouse counter.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) L-61-2 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`, `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`.
Changed files: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/observe-alerts.ts`. Historical stage analysis above is retained; no runtime probe was run.
