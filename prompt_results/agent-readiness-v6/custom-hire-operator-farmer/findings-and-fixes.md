# Findings and fixes — custom hire operator farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### F26-02 — Low — `quote_custom_job` and `accept_custom_job` have no hand-written `inputSchema` and no dedic

**Finding (source-verified).** `quote_custom_job` and `accept_custom_job` have no hand-written `inputSchema` and no dedicated entry in `input-schema-fallbacks.ts`; `offerId`, `hours`, `completed` and `daysLate` validate only because they belong to `COMMON_TOOL_ARG_KEYS`, so a future rename silently narrows the advertised service surface.

**Fix.** Add explicit per-tool fallback entries with the exact aliases for `quote_custom_job` and `accept_custom_job`.

**Positive regression scenario (proposed).** Provider call passes a published `offerId` with `hours`/`completed`/`daysLate` and sees them reflected in the result.

**Negative regression scenario (proposed).** Provider call sends an unknown offer id and receives `NO_OFFER` with no cash movement.

## Resolved since the prior audit

- **F26-01 (High) resolved** — `custom-job-market.ts#customJobFieldEffect` keeps the ordered operation (`custom_harvest` -> `combine_harvest`) instead of replacing it with `till`.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/community.ts#waterSetbackGate`, `src/farmbench/engine/reputation.ts#regulatorStandingView`. Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
