# Audit: weather-spray-stop-breaches farmer (v2)

**Verdict: Mostly ready, with two real gaps.** Stop cutoffs, breach pricing, drift deposition and complaint routing are live and settled. But the stop rule is evaluated at work-order completion rather than as a live mid-job halt, and `rainfastMet` is a pre-application dry-hours gate — post-spray rain does not revoke efficacy or force rework.

**Lens:** rain and wind spray stops; the edge is obeying stop-spray rules and understanding breach pricing and drift physics. Scope excludes nutrient rates, machinery upkeep and marketing except where a spray-stop decision changes them.

**Method:** source-first. Intent from non-test `lat.md/*.md` + root `README.md`; behavior from direct `src/farmbench/**` reads plus a Node 26 `--experimental-strip-types` runtime probe of pure helpers (no file writes, no live provider). **`S` = source-verified, `R` = runtime-probed.** No full CLI season run (`bun` unavailable).

## Stage documents

1. [Orientation](stage-1-orientation.md)
2. [Stop rules](stage-2-stop-rules.md)
3. [Breach pricing](stage-3-breach-pricing.md)
4. [Drift term](stage-4-drift-term.md)
5. [Job wiring](stage-5-job-wiring.md)
6. [Rainfast](stage-6-rainfast.md)
7. [Profit](stage-7-profit.md)

## Key design docs

- `lat.md/compliance-trade.md` — spray rules, breaches, drift terms and penalties.
- `lat.md/weather.md#Field weather` — field wind/rain and drift deposition.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — spray and compliance tool groups.

## Key source symbols

`engine/spray-ticket-terms.ts#weatherForSprayStop` (`:226`), `#sprayStopBreach` (`:241`), `#priceSprayStopBreach` (`:266`), `#applySprayTicketDriftTerm` (`:167`), `#sprayTicketDriftMultiplier` (`:149`); `engine/crop-operations.ts` spray completion (`:685-930`); `engine/crop-interventions.ts:294,327`; `engine/weather.ts#driftDepositionFactor` (`:1340`); `engine/application-constraints.ts#rainfastMet` (`:136`); `tools/registry/observability.ts:2525`.

## Bottom line

**Works:** weather-derived stop cutoffs, real breach penalties with complaint routing, ticket-precision drift modifiers, physical deposition, and settlement inside the actual spray work-order loop.

**Broken/missing:** no live mid-job stop action — the rule is checked after the job completes; no post-spray rain washoff/rework; the `get_spray_stop_status` read is the only forecasting aid.
