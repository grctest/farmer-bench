# Stage 1: Orientation — beneficial-insects-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | One registration per tool; provider-visible | source-verified |
| Reachable | Field/greenhouse seam prerequisites, cash, enable tools | source-verified |
| Executed | Observability tools route to real handlers | source-verified |
| Effective | Profiles and active-release views from same authority settlement uses | source-verified |
| Observable | `BENEFICIAL_PROFILES` + active releases + alerts published | source-verified |
| Settled | Read-only stage; no cash posting | source-verified |
| Repeatable | Year-aware active-window reads | source-verified |

## Trace (source-verified)

An agent reads `get_observation`/field status to learn target guilds, field pressure, active releases and remaining persistence from published `BENEFICIAL_PROFILES` and `activeBeneficialReleaseView`; no hidden constant is required. `buildObservation` publishes profiles (`observe.ts:300`) and `observe-alerts.ts:2079` publishes active releases.

## Positive path

A fresh field with no releases shows factor 1 and no active-release rows.

## Negative / guard path

None at this stage.

## Exact source symbols

- `engine/beneficials.ts#BENEFICIAL_PROFILES#activeBeneficialReleaseView`
- `engine/observe.ts#buildObservation`
- `engine/observe-alerts.ts`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`, `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`.
Changed files: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/observe-alerts.ts`. Historical stage analysis above is retained; no runtime probe was run.
