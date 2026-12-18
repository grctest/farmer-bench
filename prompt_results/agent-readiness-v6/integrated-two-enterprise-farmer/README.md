# Integrated two-enterprise farmer - FarmBench agentic-readiness audit

**Audit header (applies to every document in this folder)**

| Field | Value |
| --- | --- |
| Seed | `1` (designated; no run was executed) |
| Ruleset | `realism_v1` - the only ruleset `resolveRunConfig` produces |
| Opening scenario | `standard` canonical opening (`CANONICAL_OPENING_ID`, `configId: 'standard'`) |
| Horizon | 365 days / 1,460 ticks |
| Linked pair audited | Cattle (beef cow-calf) + crop forage (alfalfa / cover-mix hay-silage loop) |
| Audit kind | Source-only. **No** `bun test`, no full check chain, no live model provider, no dispatcher probe. |
| Runtime evidence | None. Every runtime-behaviour row is marked **not re-probed**. |

## Method and evidence classes

Work was source-first: the design docs under `lat.md/` (all non-test pages), `README.md` and
`CHANGELOG.md` were read first, then reality was re-derived from current code starting at
`TOOL_REGISTRY` and following `availableToolsForState` → `validateToolArgs` /
`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation →
ledger/scoring → invariants. Every material claim carries one of:

- **source-verified** - read directly in the current source at the named symbol.
- **committed-artifact** - stated by a committed `lat.md`/docs artifact; dated evidence, not proof
  that today's source behaves identically.
- **historical** - carried from the audit prompt's implementation notes or prior reports.
- **runtime-probed** - none in this audit (operator did not authorize a probe).

A helper, constant or notice with no live caller is not treated as an implemented loop. Arithmetic
over source can prove an impossibility (for example a budget that cannot bind to real consumption),
but it cannot prove that a dispatcher path succeeds.

## Overall verdict

**Partially functional.** The two-enterprise loop is exposed and reachable through one registered
entry per tool, and the main seams (forage → hay lot → herd reserve → manure → soil; harvest guard
against a forage cut; honey hold at every outlet) are wired in source. Two cross-domain settlement
defects, two planning/economics defects, one NAV-valuation double count and one low-severity
bookkeeping lag remain:

| Id | Severity | Summary |
| --- | --- | --- |
| F-01 | **High** | `grazeCoverCrop` mixes per-head totals with per-hectare units: herd manure and soil N are credited `areaHa` times too high (194 kg instead of 12 kg for one cow-day on 40 ac). |
| F-02 | Medium | Cured compost applied from a windrow books the amendment slow-release N credit **and** first-year manure N for the same mass; the amendment credit is also independent of applied mass/field size. |
| F-03 | Medium | Forage winter head-day budget (F19-02, still open): demand uses a fixed mid-winter/range/-2 C species ration and ignores the herd's persisted ration, housing, reserves, pasture intake and season; `forageCoverDays` counts non-forage species at a 0.1 kg/head fallback. |
| F-04 | Medium | `applyForageBudgetClosure` auto-purchases emergency feed at Night at 30 c/kg with **no cash gate**: a caller-set budget can drive cash arbitrarily negative and bankrupt the run, at a price above the catalog hay quote. |
| F-05 | Low | Selling hay leaves the `ForageLotRecord` live until the next Night pass, so bale-storage capacity, the 24-lot cap and combustion alerts lag intraday. |
| F-06 | Medium | A mow/bale adds a valued `hay` inventory lot without reducing the still-valued perennial stand, so combined NAV counts one season's growth twice. |

**Technical support:** partially functional (source-verified wiring; F-01/F-02 are settlement
defects, F-03/F-04 are agent-facing planning/economics defects).
**Economic result:** not established. No fixed-seed 365-day run was executed, so neither
profitability nor failure of the persona is claimed. The reference-year artifact is unprofitable on
all three published seeds (committed-artifact), so no profitability may be assumed.

## Index

| Document | Stage |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Orientation - both domains, prerequisites, deadlines, capacity |
| [02-shared-input.md](02-shared-input.md) | Shared input - forage/hay into livestock feed |
| [03-partner-enterprise-work.md](03-partner-enterprise-work.md) | Partner enterprise work - feed, water, care, plant, spray, harvest, work orders |
| [04-return-flow.md](04-return-flow.md) | Return flow - manure haul/compost/application into soil nutrients |
| [05-work-order-interaction.md](05-work-order-interaction.md) | Work-order interaction - contention, activation, preemption, carry-over |
| [06-sales.md](06-sales.md) | Sales - separate settlement of both outputs |
| [07-profit-invariants-repeatability.md](07-profit-invariants-repeatability.md) | Profit, invariants, repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | What was verified, how, and what remains unverified |
