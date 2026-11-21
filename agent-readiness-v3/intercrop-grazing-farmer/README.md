# Agent readiness review (v3) — the intercrop-grazing farmer

This folder is a fresh, code-derived audit of whether an AI agent can run one narrow production seam — a companion-crop integrator that plants clover/vetch/cereal rye under a cash crop, grazes the standing forage with a herd for feed and manure, then terminates for nitrogen credit and residue — through a full 365-day season on FarmBench's public tool surface, and turn a profit.

It is deliberately separate from the generic `agent-readiness/` review and the historical v1/v2 persona audits. It is also distinct from `agent-readiness-v3/regenerative-no-till-cover-crop-farmer/`: that audit tests the tillage/amendment system and treats grazing as optional; this audit tests the graze-and-terminate livestock link itself. Livestock breeding, health programmes, tillage policy, marketing, home life and succession are out of scope except where a companion decision changes them.

## Scope and method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`. `lat search` returned no results (no embedding key configured), so grounding used direct doc reads and verified source-symbol citations. Focus docs: `lat.md/crops.md#Intercropping and polyculture`, `lat.md/livestock-systems.md#Housing and grazing`, `lat.md/livestock.md#Herds`, `lat.md/nutrient-herd-detail.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
2. Skimmed the related v2/v3 `regenerative-no-till-cover-crop-farmer` folders as a finding inventory only. Every status below was re-derived from current source and fresh seed-1 probes, never copied.
3. Adopted the persona with fixed seed `1` through the public dispatcher: `createRun({ seed: '1' })` -> `createSession` -> `invokeTool`, advancing real phases (`end_phase` x3, `end_day` on reflection) to the year boundary. No live model provider. Probes: `/tmp/opencode/probe-intercrop-grazing-farmer.ts`, `...-v2.ts` and `probe3.ts` (Bun at `/workspace/.tools/bun`). A transient EIO condition on the workspace mount required running the probes against a byte-identical copy of `src/` under `/tmp/opencode/fb2/`; no source files were modified.
4. Every claim cites `lat.md/<file>#<Section>` and/or `src/<path>:<line>` verified against the working tree.

## Bottom line (fresh, current code)

**The plant -> graze -> terminate seam is genuinely exposed and settles real state, but the grazing leg is a thin, partially decoupled model, and the two-layer farm is still not profitable on a fixed seed.**

- **What works now (verified with seed 1):** `plant_intercrop` charges the published per-acre seed cost (+104,000¢ vetch / +128,000¢ clover on 40 ac) and adds standing forage; `intercropFactor` applies a real 0.93 clover / 0.95 vetch / 0.97 rye competition multiplier to crop quality and returns to 1 on termination (`src/farmbench/engine/intercropping.ts:20-42,286-300`; `src/farmbench/engine/agronomy.ts:866`). `graze_cover_crop` converts forage into herd feed reserve and manure N (probe: +20,234 kg feed reserve, +3.6 kg N/ha soil for one 5-day bout; `intercropping.ts:146-233`) and enforces a 21-day rest (`PRECONDITION_FAILED` on day 1 and day 21; `OK` after 21 full rest days). `terminate_intercrop` banks the exact published per-species credit (probe: clover 45.8 -> 100.8 nitrate = +55 kg N/ha), returns 60% of residual biomass as residue, zeroes forage, and applies a >=30-day maturity gate (`intercropping.ts:235-284,50-51`). Post-v2 fixes confirmed: handler args accepted by schema, grazing gated on herd presence (`src/farmbench/tools/registry/intercropping.ts:50-51`), grazing records invariant-checked (`src/farmbench/engine/state/invariants-extra.ts:350-365`).
- **What is broken or missing now:** grazed forage is credited to `feedReserveKg` but **not** `feedReserveValueCents`, so `feedQualityFromValue` derates it to 0.5 and half the feed benefit disappears (probe: quality 1.0 -> 0.5; `intercropping.ts:217-220`, `src/farmbench/engine/livestock-tick.ts:649-655,705-706`); cover grazing bypasses the rich paddock model (`checkRotation`/`grazePaddock`/`restPaddockGrowth`/parasite/overgraze) and only borrows two constants (`grazing.ts:79-91`); the residual check compares centimetres-times-100 to kg/ha (`intercropping.ts:180,184`); orientation tools omit forage/rest/termination readiness (`src/farmbench/tools/registry/observability.ts:158-192`, `src/farmbench/engine/observe.ts:175-186`); a stale `cover_ready` alert and `terminate_intercrop` lever persist after termination (`observe.ts:1878-1887`, `src/farmbench/engine/profit-opportunities.ts:322-323`); `graze_cover_crop` is not advertised as a profit lever or in the provider cheat sheet (`src/farmbench/providers/prompt.ts:161-162`); the documented cereal-rye immobilization penalty has no live caller (`src/farmbench/engine/nutrient-recommendations.ts:158-173,499-505`, `src/farmbench/tools/registry-work-orders.ts:604-606`).
- **Profit reality (seed 1):** a full companion+graze+terminate strategy year scores `-5,536,437¢` versus the shipped scripted baseline `-5,634,594¢` — a modest grazing/feed improvement that does not change the sign. Clover/vetch seed (104,000-128,000¢ on 40 ac) has no companion sale premium; the gap is the project-level fixed-cost/yield calibration item (`lat.md/agent-readiness.md:27,35`), not a graze-specific exploit.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| IG-1 | High | NEW (still-open) | Grazed forage adds `feedReserveKg` but no `feedReserveValueCents`; feed quality drops to 0.5, halving the feed-budget benefit. |
| IG-2 | High | NEW (still-open) | Cover grazing bypasses `checkRotation`/`grazePaddock`/`restPaddockGrowth`/parasite/overgraze; companion forage never regrows. |
| IG-3 | Medium | NEW (still-open) | Residual gate misuses `RESIDUAL_MIN_CM * 100` as a kg/ha forage floor. |
| IG-4 | High | FIXED (partial) | `get_intercrop_status` works; `get_field_status`, `get_observation` and the status row omit forage, rest clock and termination readiness. |
| IG-5 | Medium | still-open | Stale `cover_ready` alert and `terminate_intercrop` lever after a successful termination; two alert sources disagree. |
| IG-6 | Medium | NEW (still-open) | `graze_cover_crop` is absent from profit levers and the provider core-tool cheat sheet. |
| IG-7 | Medium | NEW (still-open) | Cereal-rye immobilization penalty is unreachable from the live tool surface. |
| IG-8 | Medium | NEW (still-open) | `manureHandlingEconomics` is pure/unposted; grazing manure bypasses the storage/economics seam and `herd.manureKg`. |
| IG-9 | Medium | FIXED (partial) | Per-species N credit is live on `terminate_intercrop`; zoned termination still lacks profile-credit parity. |
| IG-10 | High | still-open (external data) | No profitable fixed-seed companion year; profitability floors/fixed-cost calibration still open. |
| IG-11 | Low | FIXED | Post-v2 seam fixes verified: schema args, herd gating, 30-day gate, per-species credit, competition factor, state invariant. |
| IG-12 | Low | NEW (still-open) | Grazing is species-agnostic (25 kg/head/day for all species) and small range herds are quickly depopulated by fox raids. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — what `get_intercrop_status`, `get_field_status`, `get_observation` and levers reveal about companions and forage. |
| [stage-2-planting.md](stage-2-planting.md) | Planting — profiles, seed costs, forage, competition factor, schema and settlement. |
| [stage-3-grazing.md](stage-3-grazing.md) | Grazing — feed and manure conversion, rest/residual gates, bypassed paddock model, unit mismatch. |
| [stage-4-termination.md](stage-4-termination.md) | Termination — maturity gate, N credit, residue, zoned fields, year boundaries, stale signals. |
| [stage-5-herd-accounts.md](stage-5-herd-accounts.md) | Herd accounts — feed-budget relief, reserve cover days, feed-quality derating, manure return. |
| [stage-6-cash-crop-interplay.md](stage-6-cash-crop-interplay.md) | Cash-crop interplay — establishment competition versus N credit and forage on the same field. |
| [stage-7-profit.md](stage-7-profit.md) | Profit — fixed-seed 365-day score, cost stack, calibration limits. |
| [findings-and-fixes.md](findings-and-fixes.md) | Consolidated severity-ranked findings, v2/v3 status, exact file/symbol fixes and regression tests. |

## Severity legend

- **Critical** — deterministically terminates a run or makes a mandated input unusable. (None found in this seam in the current tree.)
- **High** — blocks profitability, makes the core interaction unobservable, or materially misprices the companion's feed/soil benefit.
- **Medium** — a documented capability is advisory/inert/inconsistent, an agent is offered a dead or stale action, or a unit/model mismatch degrades realism.
- **Low** — documentation drift, cosmetic alias/schema gaps, or an edge-case guard.
- **Status:** `NEW` surfaced in this v3 audit; `still-open` reproduced against current code; `FIXED` verified in current source/probes; `FIXED (partial)` main fix landed with named residual gaps.
