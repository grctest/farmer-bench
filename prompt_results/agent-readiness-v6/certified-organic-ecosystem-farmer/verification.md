# Verification — certified-organic + ecosystem-services farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at current HEAD `b170effb` (2026-11-28). Design docs used as implementation map: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `compliance-trade.md`, `enterprise-economics.md`, `marketing-channels.md`, `information-programs.md`, `environmental-systems.md`, `land-water.md`, `community-welfare.md`, `finance.md`, `finance-night.md`, `scoring.md`, `entity-readiness-implementation.md`. No `plans/`, `deferred/`, tests or `.cache` used as authority.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All stage traces, F09-01, and the four resolved-status re-checks. |
| committed-artifact | `lat.md/agent-readiness.md` wiring claims; catalog values; CHANGELOG notes. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier v6 folder, leads only; every status re-derived. |

## Recorded persona parameters

Seed `3`, ruleset `standard`, opening `default crop farm`, horizon `365 days (yearIndex 0)`. No `bun test`, full check chain, live model, or fixed-seed season run.

## Source-derived arithmetic (not runtime proof)

- `certificationUnreachableThisRun` (`certifications.ts:176`): `organic` ⇒ `3*365 = 1095 > 365 - day`, true for all `day ∈ [1,365]`. This proves the 18% premium is unreachable inside the run without executing anything.
- `organic_transitional` (0y/9%) and `pollinator_friendly` (0y/6%) satisfy `0 > 365 - day = false`, so they are reachable; actual audit/premium outcomes at runtime are **not re-probed**.
- Source reasoning cannot prove a dispatcher path succeeds or that a premium actually posts.

## Re-check of prior findings

| Prior item | Current status | Basis | Evidence |
|---|---|---|---|
| Night audit unwired | **Resolved** | `lending-night.ts#settlementSweepsNight:132` | source-verified |
| Auto-log unwired | **Resolved** | `scheduler/index.ts:2090` | source-verified |
| `executeCommand` dead path | **Resolved as intentional** | `@intentional-unwired` + `lat.md` doc | source + committed-artifact |
| Doc claims hooks dead | **Resolved** | `lat.md/agent-readiness.md` updated | committed-artifact |
| 3-year organic premium | **Open as F09-01** | catalog + `certificationUnreachableThisRun:176` | source-verified |

## Limits

Source reasoning establishes the horizon impossibility and the wiring of the fixed seams; it cannot prove a dispatcher path succeeds, a premium actually posts, or the persona is profitable. **Economic verdict: Not verifiable.**

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`, `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded`, `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`; changed files `src/farmbench/engine/certifications.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/engine/programs.ts`, `src/farmbench/engine/scheduler/index.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
