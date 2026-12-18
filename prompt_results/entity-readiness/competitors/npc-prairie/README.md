# NPC competitor `npc-prairie` — entity readiness audit

- Prompt: `prompts/plan-prompt/competitor-03-npc-prairie.md`
- Repository: `/workspace/farmer-bench` (read-only audit; only this folder was written)
- Date: 2026-12-18
- Method: source-first. No `bun test`, no check chain, no live model provider and no dispatcher probe were run.

## Audit record (fixed inputs)

| Knob | Value |
|---|---|
| Seed | `npc-prairie-audit-2026` (chosen for this audit; recorded for repeatability, not executed) |
| Ruleset | `realism_v1` (the only ruleset) |
| Opening scenario | `standard` — `CANONICAL_OPENING_ID` at year 0, day 1, morning |
| Horizon | 365 days = 1,460 ticks (one crop year) |
| Execution | none (no runtime probe authorized) |

The seed only changes seed-derived quantities (opening jitter). Every structural
claim below is seed-independent source arithmetic. Nothing in this folder is
**runtime-probed**.

**Scripted-actor declaration.** `npc-prairie` is a scripted competitor. The
arena tick may read only its own catalog definitions, the persisted arena and
the completed clock; it must never read live farm state, the farm seed or
private archives. Source check: `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState`
reads `state.competitors` and `completedClock` only, and
`#competitorOpeningEconomics(definition, seed)` takes no farm object. The
`get_competitors` tool does read farm state (NAV, inventory, workers) to build
the *farm's* side of the comparison, but the NPC rows it publishes are copies of
arena state (`#publicCompetitorRows`).

## Entity facts (committed-artifact)

From `src/farmbench/catalog/data/competitors/competitors.json` (row `npc-prairie`,
lines 31–43):

| Field | Value |
|---|---|
| Name | Prairie Grain Partners |
| Acres | 1,120 |
| Starting NAV | 780,000,000 cents ($7.8M ≈ 696,429 ¢/ac ≈ $6,964/ac) |
| Crops | corn, soybean |
| Labour crew | 5 |
| Machines | 9 |
| Contractor capacity | 55% |
| Behaviour | aggressive |
| Provenance | estimate / low |

The opening NAV/acre and the 55% share sit inside the registered provisional
bands `competitor-average-starting-nav-cents-acre` (500,000–1,000,000 ¢/ac,
±25%) and `competitor-average-contractor-capacity-pct` (10–55%, ±50%) in
`src/farmbench/catalog/provisional.ts` and `src/farmbench/catalog/source-register.ts`.
The 55% is the band's top edge; the daily-return constants are not registered at all.

## Verdict

**Overall: Partially functional.**

- **Technical support: partial.** The entity is genuinely wired: one catalog
  row, one arena row, arena created at run open, advanced once per day by the
  canonical tick set, idempotent on a repeated clock, rows copied and immutable.
  But its contractor share never reaches the contractor booking path, its
  market-basis clearing never reaches a sale, and its elevator occupancy
  saturates every receiving day inside the rolling window while a booking made
  more than a week ahead bypasses the check entirely.
- **Economic result: not established.** The NPC's NAV path is a deterministic
  positive ratchet (about 32 bps/day for the aggressive prairie, ≈3.2× per
  year) with no costs and no downside, driven by unregistered constants. Its
  55% contractor share has no economic bite on the agent. Its elevator share
  saturates the 5,000-bu shared day. The only scored effect is a constant
  −20 bps NAV adjustment (−0.2%) applied to both opening and terminal NAV.

## Stage index (section 3)

| # | Document | Stage | Verdict |
|---|---|---|---|
| 1 | `stage-01-catalog-identity.md` | Catalog identity | Fully functional |
| 2 | `stage-02-seeded-opening.md` | Seeded opening | Fully functional (source-derived) |
| 3 | `stage-03-tick-advancement.md` | Tick advancement | Partially functional |
| 4 | `stage-04-shared-contention.md` | Shared contention | Partially functional |
| 5 | `stage-05-reporting.md` | Reporting | Fully functional |

Supporting documents: `findings-and-fixes.md` (all findings, ranked, with fixes
and regression scenarios) and `verification.md` (what was checked, what was not,
and evidence-class limits).

## Findings at a glance

**16 findings: 0 Critical, 4 High, 7 Medium, 5 Low.**

| ID | Severity | One line |
|---|---|---|
| NP-01 | High | The 55% contractor share is advisory-only: `shareArenaCapacity` never reaches `hire_contractor`/`bookContractor`. |
| NP-02 | High | NPC market supply prices a shared basis only in a `get_competitors` readout; no sale path consumes it. |
| NP-03 | High | The clamped NPC total fills every elevator day (5,000/5,000), so within-window bookings at 5,000-bu receivers are impossible. |
| NP-04 | High | NPC elevator occupancy exists only for a rolling 7-day window, so the same day is "free" when booked early and "full" when booked late; `haul_load` never re-checks. |
| NP-05 | Medium | Per-slot `ownerId` is index-rotated while `bookedUnits` is the four-NPC aggregate. |
| NP-06 | Medium | `state.contractorCapacityPct` has no production writer; two read tools publish different contractor capacities. |
| NP-07 | Medium | Four receiving-capacity read paths use four different formulas (one ignores NPC, one ignores farm). |
| NP-08 | Medium | `scheduleHaulBooking` books a delivery without mirroring it onto `farmBookedUnits`. |
| NP-09 | Medium | The live competitor NAV tick is a monotone ratchet (no downside) with unregistered return constants; the runner's price-strength model is dead. |
| NP-10 | Medium | The arena NAV adjustment saturates at −20 bps and is absent from `navFor`, the observation and the relative-NAV row. |
| NP-11 | Medium | Committed test NF-06 expects a 2,500-bu booking to succeed while its own setup has 5,000 NPC bu against a 5,000-bu cap. |
| NP-12 | Low | `competitorArenaSummary` mixes 7-day slot totals with per-day owner units and publishes a "120%" contractor capacity. |
| NP-13 | Low | `get_competitors` declares paging/date/zone args and silently ignores them (no `ignoredArgs`). |
| NP-14 | Low | `get_shared_market` defaults to service `drill`, which its own enum excludes, and publishes a different capacity than `get_competitors`. |
| NP-15 | Low | `CreateRunOptions.competitors?: boolean` is a dead option; the arena is always seeded when the catalog has competitors. |
| NP-16 | Low | `starting_parcel_ids` is validated but never consumed, and all four NPCs name the same parcel. |

## Evidence classes

- **source-verified** — read from current source in this tree (the bulk of this audit).
- **committed-artifact** — shipped JSON, generated tool reference, or a committed test/manifest: dated evidence, not proof that today's runtime behaves identically.
- **runtime-probed** — none.
- **historical** — prior reports or changelog statements; used only for context, never for current status. The previous report in this folder is superseded by these documents.
