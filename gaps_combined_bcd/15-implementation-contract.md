# 15 — Cross-cutting implementation contract and roadmap

**Merged from: gaps_b/README (cross-cutting contract) + gaps_b/13 (roadmap and gates) + gaps_d/README (ground rules)**

Every workstream in this folder follows the same construction pattern, distilled once
here so the individual docs stay short. The point is realism without breaking the
benchmark's determinism or comparability claims.

## Construction rules

### State

1. **Optional seams, canonical omission.** New state lives on optional extended seams that
   are canonically omitted when absent, so `standard` ruleset hashes stay legacy-identical
   (`lat.md/design-decisions.md` §Realism behind data presence, `lat.md/state-model.md`
   §Core and extensions). Presence-activated domains resolve through
   `activeDomains`/`hasDomain` (`lat.md/state-model.md` §Active domains).
2. **Every seam gets an invariant module** wired into `assertStateInvariants`
   (`lat.md/invariants.md`), so failures attribute to exactly one subsystem.
3. **Bound every record list** (lots, events, windrows, rosters, tests, parts) with a cap
   and deterministic pruning, as the agent-memory and seam caps already do
   (`lat.md/agent-memory.md` §Memory sections).
4. **No catalog objects in state** — runs bind by the hashed catalog bundle
   (`lat.md/state-seams.md` §Catalog references).

### Time, randomness, and physics

5. **A new RNG stream per stochastic domain** in `RNG_STREAMS`, addressed by seed, day,
   phase, and index (`lat.md/simulation.md` §Determinism). Never draw from an existing
   stream. Streams named in this plan: `forage`, `forage.storage`, `hatchery`,
   `spray.hygiene`, `predation`, `consult.reliability`, `manure.compost`, `weather.ops`,
   `markets.report`, `livestock.drench`, `labour.cert`.
   **Stream-name correction (additive, verified against `src/farmbench/core/rng.ts`):**
   `parasites.resistance` is already declared as a reserved stream and is unused, so the
   anthelmintic-resistance draw in doc 14 should use it instead of the proposed
   `livestock.drench` name (the original name above is retained as the proposal label).
   Doc 06a's physical letters add one new stream, `mail.arrival`. Before adding any stream,
   read `RNG_STREAMS` and confirm no collision or unused reserved stream already fits.
6. **Tick work goes in the canonical order** (existing system or a new registered
   `TickSystem`); `assertSameSystemSet` must keep failing loudly on drift
   (`lat.md/design-decisions.md` §Comparability contracts).
7. **Night-only work is a new Night subsystem with a frozen position** in the Night order
   (`lat.md/finance-night.md`); reordering is a golden-review event.
8. **Night is non-interactive**: anything that must happen overnight (frost protection,
   predation, incubation, spoilage) is *armed in an interactive phase* and settles on the
   Night tick, or rides a standing automation rule (`lat.md/scheduler.md` §Standing night
   automations).
9. **Field/livestock work that consumes crew, machines, fuel, or daylight must be a work
   order** so capacity, fatigue, certification, and coverage rules apply
   (`lat.md/scheduler.md`).

### Tools and observation

10. **Register tools once** in a domain group with phase gates, bounded payloads, and
    canonical result codes (`lat.md/tools.md`, `lat.md/tool-domains.md`); prefer an
    action-table over a mega-tool (`lat.md/tool-plumbing.md` §Livestock action tables).
11. **A gap the agent cannot see is not a decision**: add alerts and due-work notices to
    `buildObservation` with the existing volume caps and terminal filtering
    (`lat.md/tools.md` §Observations).
12. **Delayed third-party outputs use the shared latency rule** from doc 06: seeded
    turnaround days, visible pending state, no inbox.
13. **Previews, not hidden truth**: reads and advice are noisy, bounded, and observability-
    respecting (`lat.md/providers.md` §Fidelity and perturbation). No tool or specialist
    ever publishes hidden state exactly.

### Data

14. **Profiles, costs, intervals, and curves ship as versioned catalog JSON** with schema
    validation, a source-register citation, and a provisional tag where uncalibrated
    (`lat.md/catalog-domains.md` §Registers and realism data). Prefer extension budgets
    and FINBIN-style figures over invented values.

### Money and scoring

15. **Every charge/revenue posts through the ledger** as a balanced posting
    (`lat.md/finance.md` §Ledger).
16. **New mechanics are NAV-neutral until used**, and neutral-factor-by-absence is the
    pattern: `perennialBlockFactor`, `intercropFactor`, and `beneficialFieldFactor` return
    exactly 1 with no record (`lat.md/crops.md`). Feed cost savings show up as lower
    livestock cost, never a new revenue line; no activity may dominate NAV (the
    ancillary-income dominance guard is the model, `lat.md/enterprise-economics.md`
    §Ancillary income).
17. **Prefer existing effect surfaces**: thread new state into `feedQualityFromValue`,
    `sprayCoverageEfficacy`, `welfareIndex`, `breakdownHazard`, `wellCapacityMm`,
    `effectiveDrainageCoefficientMmPerDay`, `reserveCoverageDays`, and their siblings
    rather than building parallel formulas. One disease model, one quarantine flag, one
    capacity economy.
18. **Conduct, welfare, and stewardship report beside NAV**, not inside it
    (`lat.md/runner-scripts.md` §Difficulty, conduct, and stewardship). Natural additions
    from this plan: forage self-sufficiency, predation and disposal discipline,
    maintenance compliance, roster coverage, consult-quality, and market-cadence
    consistency.

### Tests and validity

19. **Unit specs under `lat.md/tests/` with `require-code-mention: true`** and `// @lat:`
    backlinks per test group (`lat.md/testing.md` §Test specifications).
20. **Every workstream ships a persona or scenario family** that forces its decision, not
    just happy-path units (`lat.md/runner-scripts.md` §Personas and scenarios).
21. **Exploit probes for anything creating inventory, revenue, or liquidation**: hay
    buy-bale-sell loops, grain-to-silage markup, skipped-cleanout benefits, hidden-dead-
    animal tricks, report-day arbitrage, consultant-as-oracle
    (`lat.md/validity.md` §Exploits, metamorphic, and counterfactual).
22. **Golden and comparability gates**: standard no-op and scripted runs unchanged when
    seams are absent; any canonical-order, Night-order, or scoring change requires the
    golden-update trailer, a CHANGELOG comparability note, and review
    (`lat.md/testing.md` §Golden runs, root `README.md`).

### Additional cross-cutting rules (revision addendum)

These supplement rules 1–22 without replacing any of them.

23. **Tool-surface budget.** The fourteen workstreams add roughly 70–80 tools. Providers see
    tool schemas every phase, so an unbounded surface risks context overflow and
    non-rankable attempts. Cap new tools per phase per workstream; prefer action-tables;
    gate every new tool group on `activeDomains`/scenario presence so an enterprise that is
    not enabled never appears in provider schemas; and run the existing prompt-size /
    context-window guards (`lat.md/tools.md` §Tool registry, `lat.md/providers.md`
    §Session loop) before adding a group. This is a hard gate, not a preference.
24. **Duty-hour reservation.** Docs 04, 05, 10, 11, and 14 all generate recurring duties that
    draw on the same bounded crew capacity. Before more than one of them ships, reserve a
    fixed slice of each phase's crew hours for standing duties and spend it in this priority
    order: water/feed/milking → perinatal and night checks → facility and ventilation checks
    → routine PM. Uncovered duties feed the existing care-neglect, fatigue, and welfare paths
    (`lat.md/community-welfare.md` §Animal care, `lat.md/scheduler.md` §Capacity); a work order
    must never be silently starved by a new duty source.
25. **Prevention must pay within the scoring horizon.** Many of these mechanics (PM, sprayer
    cleanout, bedding hygiene, rosters, predator control, greenhouse setpoints) cost now and
    only pay if a rare event lands. Each prevention-heavy doc must name at least one: (a) a
    short feedback loop where neglect produces a visible failure within weeks, (b) a
    published conduct/stewardship metric, or (c) a higher-frequency scenario pack. The docs
    that have been annotated for this are 03, 04, 05, 09, 10, and 11.
26. **Benchmark-discrimination acceptance.** Every workstream adds the standard test: a
    persona or ablation in which the *right decision beats passive play in expectation* over
    the seed set, not merely an engineering check that the mechanic is deterministic. Model
    discrimination (human baseline vs model) is reported beside NAV. The root `README.md` is
    stale on this point: the `survivalist` lifecycle driver, scenario library, baselines, and
    calibration bands already exist in `src/` (`src/farmbench/runner/lifecycle-drivers.ts`,
    `src/farmbench/runner/scenario-library.ts`, `src/farmbench/validity/baselines.ts`). So
    "add a persona" means extending those existing vehicles, not inventing a new harness.
27. **Letters are an enabler, not an office.** Doc 06a's `letters` seam and shared latency rule
    ship in Wave 1 because docs 01, 10, and 12 consume the latency rule. It stays bounded,
    scenario-gated, and routing-only — no reply, thread, extraction, or commitment path.
28. **Generic trigger / replan.** Generalize the existing `set_automation` rule kinds and
    `farmPlanVariance` surface (`lat.md/scheduler.md` §Standing night automations,
    `lat.md/runner-scripts.md` §Whole-farm planning and budgeting) so an agent can state a
    bounded conditional intent — "if soil moisture is below X by day Y, irrigate", "if cover
    days fall below Z, buy hay" — and have the Night tick check and report it. This is an
    operational trigger, not a written multi-year plan; it responds to the most agentic idea
    in gaps_b/11 that was dropped with the office work. Cost and visibility are bounded, and
    it never reveals hidden truth.
29. **Seasonal crosswalk.** [Doc 16](16-farm-calendar.md) is the week-by-week index of which
    workstreams collide. It adds no mechanics; it is the lens that keeps the plan about
    farming life rather than isolated feature tickets.

## Sequencing

A practical order that minimizes rework:

1. **P0 vertical slices first** (docs 01–05). Each ships state → tool → tick → observation
   → test end-to-end on a narrow catalog before broadening.
2. **Shared agentic surfaces once**: the latency rule (doc 06) and roster/authority
   primitives (doc 04) are built once and consumed by every later workstream.
3. **P1 workstreams next** (docs 06–12), ordered by reuse readiness: consultations and
   manure storage have the fewest dependencies; water operations and shop depend on doc
   04's roster duties; market rhythm is independent.
4. **P2 depth last** (docs 13–14), after harvest and handling surfaces stabilize.
5. **Scenario packs and calibration after the mechanics stabilize** — measure the new
   skills without changing the base run; then replace provisional values with sourced
   bands.

## Waves and dependency map (revision addendum)

The numbered sequencing above still holds as the general order; this map makes the
dependencies explicit and is the execution view used by the README.

| Wave | Contents | Why this wave | Depends on |
|---|---|---|---|
| **W0 — enablers** | Doc 15 (these rules), doc 16 (calendar crosswalk), doc 06a (letters + shared latency rule) | No new farming physics; establishes budgets, vocabulary, and the latency primitive other docs call | Nothing |
| **W1 — shared foundations** | Doc 04 (rosters/skills/authority), doc 03 (sprayer hygiene), doc 01 (forage) | All three reuse `activeDomains`, scheduler capacity, observation alerts, and the W0 latency rule; doc 04's skill/roster primitives are the base for every later duty consumer | W0 |
| **W2 — animal and waste depth** | Doc 02 (poultry — keeps its P0 label, ships here), doc 05 (predation/bedding), doc 07 (manure storage) | Need doc 04's duty/skill surfaces and doc 01's feed/bedding inventory links; doc 02's hatchery chain is large but now has its foundation | W0, W1 |
| **W3 — systems and markets** | Doc 06b (paid specialists), docs 08–12 (smoke/lightning, greenhouse, water ops, shop/PM, market rhythm) | Independent of one another; water and shop consume doc 04's roster; greenhouse and market rhythm are mostly self-contained | W0, W1 |
| **W4 — depth polish** | Docs 13–14 (harvest logistics, herd-work days) | Need harvest settlement and handling/vet surfaces from W1–W3 | W1, W2, W3 |

If only one wave ships, ship W0 + W1: it delivers the largest agentic surface (who works,
what the sprayer carries, and the farm's own feed) with the fewest new physics. Nothing in
this map changes a doc's tier — poultry remains P0 and doc 06 remains standalone P1.

## Definition of done for a workstream

A workstream is closed when:

1. It has an optional state seam, a bounded record model, and an invariant module.
2. It has at least one tool or work-order path and one observation/alert signal.
3. It affects a real outcome (yield, cost, welfare, mortality, compliance, saleability)
   through an existing effect surface — no parallel economy.
4. It has a deterministic unit test, an invariant/property test, and a persona or scenario.
5. It has no free win, proven by an exploit probe or a written reasoning note.
6. It is documented in `lat.md/` as implemented behavior (not as a plan), with a source
   link, and `lat check` passes.
7. The comparability note is recorded, and golden fixtures are updated with the trailer if
   any existing hash legitimately changed.
8. **Prevention payoff is demonstrated** for prevention-heavy docs (rule 25), and the
   benchmark-discrimination test from rule 26 passes: the right decision beats passive play
   in expectation over the persona seed set, with the result reported beside NAV.

## What not to build (in addition to the README exclusion table)

- A second disease, nutrition, quarantine, or capacity model beside the existing ones.
- A general-purpose LLM inside the simulator writing message or document text — templates
  and seeds only.
- A free perfect information source: specialist, sensor, or data service that reveals
  hidden truth.
- A new revenue stream that can dominate NAV without an exploit probe.
- A mechanic that only works in one ruleset but is scored on the other
  (`lat.md/architecture.md` §Rulesets and comparability — never mix rulesets on one
  leaderboard).
- Home life, succession, forestry, easement brokerage — already excluded by the
  benchmark itself.
- An unbudgeted tool group that appears in every provider prompt (rule 23) — a new mechanic
  that cannot be gated behind its seam has not finished being designed.
- A new recurring duty that draws from crew capacity without the shared reservation policy
  (rule 24) — two duty sources silently competing for the same phase budget are a bug, not
  a challenge.
- A "trigger" that is really a written plan or a free oracle (rule 28) — triggers must be
  bounded, costed, and checked against observable state only.
