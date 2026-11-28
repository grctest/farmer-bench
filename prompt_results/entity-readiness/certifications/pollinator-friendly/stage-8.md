# Stage 8: Profit, invariants and repeatability

This document audits the **profit, invariants and repeatability** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Fee | `certification.ts:158-174` posts `fee_cents_per_acre * acres` (1000¢/acre for pollinator) once at enrolment | source-verified |
| Premium | `certifications.ts:960-1006` pays catalog 6% only with complete records and a clean audit draw; proration `:258-263` | source-verified |
| NAV | `scoreFarmRun` includes `certificationNavCents` `scoring.ts:21,629-632,700,1043` | source-verified |
| Invariants | `assertCertifications` `invariants-extra.ts:804-840` validates applications, dates, fees and records | source-verified |
| Year boundary | `certificationStatus` is clock-derived (`:69-95`); suspension lapses via ordinal comparison (`:74-82`); records required per year (`:464-472`) | source-verified |
| Economics | Source-only: fee 1000¢/acre, premium 6% at eligible outlets, audit probability 15%; no fixed-seed 365-day run was executed | source-verified |

## Gate assessment

Settled/durable: fee, premium and fine post once; NAV includes certification net fees; invariants bound applications. Repeatability/economics are not runtime-probed — a fixed-seed second season was not executed, so entity profitability is not established.

**Stage verdict:** Fully functional (source-only)

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Fee | `certification.ts:158-174` | source-verified |
| Premium | `certifications.ts:960-1006` | source-verified |
| NAV | `scoreFarmRun` | source-verified |
| Invariants | `assertCertifications` | source-verified |
| Year boundary | `certificationStatus` | source-verified |
| Economics | `Source-only: fee 1000¢/acre, premium 6% at eligible outlets, audit probability 15%; no fixed-seed 365-day run was executed` | source-verified |

## Findings raised by this stage

None.
