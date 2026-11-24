# The seedbed and plant-population farmer — agentic readiness audit (v4)

## Scope

Fresh re-analysis of one narrow persona: a stand-establishment specialist whose edge is emergence — tuning per-crop/per-acre seed populations, preparing the seedbed, choosing planter depth/downforce and replanting only when a stand truly fails. In scope: all seven stages in prompt §3 (orientation, populations, seedbed/downforce, planting settlement, early threats, stand value, profit) over the 365-day four-phase public tool surface. Fertility, pests, marketing, variety choice, home life and succession are out of scope except where an establishment decision directly changes them (`prompts/57-seedbed-plant-population-farmer.md` §5).

## Method

- Read the prompt in full; read `agent-readiness-v3/seedbed-plant-population-farmer/README.md` and `findings-and-fixes.md` fully, plus v3 stage docs. v1/v2 had no folder for this persona; v3 was the baseline. No v1/v2 findings were inherited.
- Consulted `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2/Final, V3 scenario sweep, V3 findings remediation). The V3 remediation pass is about crop/insurance/auction seams; the establishment-specific v3 gaps were not named there, so each was re-derived directly from current source.
- **Every v3 finding was re-derived against CURRENT source** by opening cited `src/...` files and verifying each symbol and caller. v1/v2/v3 fixes were consulted but not trusted blindly.
- **v3 fixed-seed probes were NOT re-run in v4 (source-verified, runtime not re-probed).** Profitability claims rest on the committed reference artifact and bidirectional flag checks, not on a fresh dispatcher run. No probe result is fabricated.

## Fresh bottom line

Establishment is now substantially **self-describing and causally live**. The three v3 "dead code" highs are repaired: crusting emergence loss and the population-based replant trigger are computed in the nightly `cropWeatherStress` path (`src/farmbench/engine/crop-zones.ts:1270-1315`) and surfaced through a new read-only `get_replant_advice` tool (`src/farmbench/tools/registry/observability.ts:1158-1219`); the cold-seedbed surprise now returns a structured `predictedSeedQuality` and `settlementRisk` at order time (`src/farmbench/tools/registry-work-order-planting.ts:742-759,929-936`). Seed-population bands are validated at booking (`:445-454`). Published profitability flags are now verified **bidirectionally** against recomputed profit (`scripts/check-reference-year.ts:13,40-55`), but the reference is only **2/3 profitable**: seed 1 −478,835¢ `profitable:false`, seeds 2–3 +945,707/+1,469,650¢ `true` (`docs/reference/scripted-year-baseline.json`). **SB-09 is PARTIAL** — honest publication is fixed, seed 1 remains unprofitable and no establishment-specific reward band exists.

Still open: the agent cannot read back the core establishment factors `populationFactor`/`seedQuality`/`yieldPotentialPerAcre` or get optimum population/depth/downforce guidance (SB-04); `frostRiskFlag`/`failedStandRisk` are written but never rolled (SB-05); downforce remains a coarse clamped penalty (SB-06); frost-gate crop scope is still narrow (SB-08 residual); and settlement still prices seed quality from completion-day soil temperature (SB-01 residual).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| SB-01 | High | FIXED (residual) | Order now predicts cold-seedbed quality and settlement risk; settlement still completion-day driven. |
| SB-02 | High | FIXED | Crusting loss now live in nightly stress and `get_replant_advice`. |
| SB-03 | High | FIXED | `replantTriggered` now live in nightly stress and advice tool. |
| SB-04 | High | still-open | No tool exposes `populationFactor`/`seedQuality`/`yieldPotentialPerAcre` or a population guide. |
| SB-05 | Medium-High | still-open | Frost override flag/risk still written but unread. |
| SB-06 | Medium | still-open | Downforce effect remains coarse and undocumented. |
| SB-07 | Medium | FIXED (partial) | Population bands now validated at order time; no guide tool. |
| SB-08 | Medium | FIXED (partial) | Forecast now seeded from weather; tender-crop scope still narrow. |
| SB-09 | Critical | PARTIAL | Published flags verified bidirectionally; 2/3 profitable (seed 1 unprofitable), no establishment band. |
| SB-10 | Info | FIXED | Prior verified-working behaviours remain in current source. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Soil texture, trafficability, stand history, new replant advice |
| [stage-2-populations.md](stage-2-populations.md) | Seed rates, population bands, order-time validation |
| [stage-3-seedbed-and-downforce.md](stage-3-seedbed-and-downforce.md) | Depth/downforce/tillage establishment factors |
| [stage-4-planting-settlement.md](stage-4-planting-settlement.md) | Bind/queue, seed cost, factor-priced stand opening |
| [stage-5-early-threats.md](stage-5-early-threats.md) | Crusting, frost, replant — now live |
| [stage-6-stand-value.md](stage-6-stand-value.md) | Growing-crop valuation of thin stands |
| [stage-7-profit.md](stage-7-profit.md) | Published profitability flags, residual economics |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, fixes, closed v3 items |

## Severity legend

- **High** — silently zeroes yield, hides the core decision input/outcome, or breaks the establishment edge.
- **Medium** — degraded information or coherence/recovery gap; workaround exists.
- **Critical** — blocks any profitable season regardless of play.
- **Info** — verified working behaviour; no fix required.
- **FIXED / still-open** — v3 status re-derived against current source; residual noted. All claims source-verified; runtime not re-probed in v4.
