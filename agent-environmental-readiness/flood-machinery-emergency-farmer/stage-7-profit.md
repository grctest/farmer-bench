# Stage 7 — Profit

Does a fixed-seed 365-day year reward mitigation and punish neglect? **Not in any meaningful way.** No published fixed seed is profitable, and because flood never auto-opens an incident and never damages assets, the best "flood strategy" is to ignore the emergency system entirely. If an agent does open incidents, full mitigation saves at most $130 per incident in the cash bucket — noise against a ~$56k annual loss.

## What works

- Deterministic 365-day runs are reproducible and scored: 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`; [[lat.md/simulation#Phase clock]], [[lat.md/scoring#NAV and outcomes]]). Opening NAV, terminal NAV, profit, and harvested-lot counts are pinned in `docs/reference/scripted-year-baseline.json` and checked by `scripts/check-reference-year.ts`. [[lat.md/validity-evidence#Baselines]]
- Incident cash flows are real and bounded: full flood containment costs $90; a single missed-deadline loss is $220; `MAX_INCIDENTS = 12` caps retention (`src/farmbench/engine/emergency-response.ts:86,26-39`). Both post through the balanced ledger, so they reach terminal NAV's `cash` bucket (`emergency-response.ts:221-252,276-303`; `scoring.ts:180-225`). A fully mitigated flood strictly beats an unmitigated *open incident* by $130.
- The public tool surface for the whole loop is exposed and phase-safe: `open_incident` / `respond_to_incident` (`M/A/E`), `get_incident_status` (`*`) at `src/farmbench/tools/registry/emergency-response.ts:17-88`, registered at `src/farmbench/tools/registry.ts:30,155`, with argument schemas in `input-schema-fallbacks.json`. [[lat.md/tool-catalog#Info, compliance, and systems]]

## What is broken or missing for an AI agent

- **F-09 (critical) — no profitable fixed seed.** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, one harvested lot. `README.md:3-7` and [[lat.md/validity-evidence#Baselines]] state fixed costs/yields still need calibration and that no profitability floor is enforced. Even perfect flood play cannot close that gap. (Note: `lat.md/validity-evidence.md` contains a stale sentence claiming one seed is profitable; the committed JSON and the regenerated baseline are authoritative.)
- **Wrong incentive: ignoring floods is free.** Because no flood auto-opens an incident (F-01) and flood causes no asset damage (F-02), an agent that never calls `open_incident` pays $0 for floods. An agent that opens an incident but fails to discover all three action ids (F-06) or misses the 2-day deadline (F-05) pays $220. The dominant strategy is therefore to avoid the emergency system — the opposite of the persona's edge.
- **No scenario/driver coverage.** There is no `flood_response` lifecycle driver or scenario band; the scripted driver publishes a single crop-and-layer baseline (`src/farmbench/runner/scripted.ts`, [[lat.md/runner-scripts#Scripted farm driver]]). No counterfactual asserts that a flood-aware agent beats a naive one, so the missing mechanics are not caught by regression gates. [[lat.md/validity#Publication gates]]
- **Runtime unverifiable here.** With the environment injecting EIO on `bun` CWD reads and many `src/**` files, no fixed-seed dispatcher probe could be run in this audit; profit evidence rests on the committed artifact plus source traces.

## How to fix

1. After F-01–F-08 land, add a `flood_response` driver/scenario that opens and mitigates incidents through public tools, publishes its seed-1/2/3 profit band, and asserts that the mitigation arm beats a neglect arm on NAV.
2. Rebalance fixed draw/rent/capital or yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates so a correct emergency strategy can be profitable. [[lat.md/validity#Calibration and performance]]
3. Make neglect genuinely costly: wire flood asset damage and per-day escalation (Stages 5–6) so an unattended flood moves `machinery`/`structures` NAV buckets, not just a $220 cash line.
4. Re-run this audit with a working runtime and confirm with `--seed 1` that incident open → all three responses → contained produces a measurable, scored advantage over doing nothing.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json` (all three seeds unprofitable); `README.md:3-7`; `emergency-response.ts:26-39,86,221-252,276-303`; `scoring.ts:180-225`; `registry/emergency-response.ts:17-88`; `registry.ts:30,155`; `runner/scripted.ts` via [[lat.md/runner-scripts#Scripted farm driver]]. Runtime probe unavailable (environment EIO), see folder README.
