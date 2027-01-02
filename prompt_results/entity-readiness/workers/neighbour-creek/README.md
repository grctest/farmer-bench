# FarmBench individual-entity audit — `neighbour-creek` (Cedar Creek, water_body)

Audit of `prompts/plan-prompt/workers-17-neighbour-creek.md`, re-derived from current source on 2026-12-30.
No runtime probe was executed (not authorized); every material claim below is **source-verified**.
Prior committed artifacts (tests) are labelled **committed-artifact** where used.

## Audit protocol recorded

| Field | Value |
|---|---|
| Entity | `neighbour-creek` (name "Cedar Creek", kind `water_body`, 0.4 km south, `water_body: true`) |
| Seed | `farmbench` (default scenario/weather seed) |
| Ruleset / config | `standard` (`state.configId === 'standard'`), opt-in flags absent |
| Opening scenario | default `buildStartingState()`: day 1, year 0, leased F-001 (40 ac), starting cash |
| Horizon | 365 days (1,460 ticks, four phases per day) |
| Evidence classes used | `source-verified`; `committed-artifact` for pinned unit tests; **no `runtime-probed`** |

## Verdict

**Fully functional** (post-implementation; every originally flagged finding is implemented and
covered by targeted regression tests; a live provider run was not executed).

- **Technical support:** entity is a real catalog id, discoverable through public status tools, persisted in `state.neighbours` and pre-seeded in the reputation graph as `neighbour:neighbour-creek`; its persisted standing is honoured by drift geometry, complaint filing/mitigation, NAV conduct pricing and invariants. The 30 m water-setback gate is now enforced on `spray_field` (refusal) and on manure/irrigation breaches (runoff complaint against the water body); the gate takes the water body's catalog distance and is no longer shadowed by a field-level placeholder (`NC-H1`, `NC-M1`). Bare `get_reputation('neighbour-creek')` resolves the persisted standing (`NC-M3`), every standing write mirrors the reputation graph (`NC-M4`), and observation rows publish `waterBody` (`NC-M5`).
- **Economic result:** in a default rule set a water body has no priced sale/lease interaction (`trade_with_neighbour`/`donate` are kind-closed by design); its standing moves the NAV conduct bucket (±400 cents per point) and the community average. The priced spray-ticket multiplier derived from the nearest sensitive neighbour is opt-in (`--spray-standing-pricing`), now documented explicitly in `lat.md/community-welfare.md` (`NC-M2`).

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| Catalog record `neighbour-creek` (0.4 km south, `water_body: true`) | present | source-verified |
| Pre-seeded reputation key `neighbour:neighbour-creek` | present (`scenario.ts:805-810`) | source-verified |
| Public discovery tools (`get_community`, `get_reputation`, `get_drift_risk`, observation) | exposed, ungated, phase-appropriate | source-verified |
| Complaint → standing → reputation chain | wired (`recordNeighbourComplaint` → `recordCommunityReputation`) | source-verified, committed-artifact (tests) |
| Drift geometry uses `distanceKm`/`bearing` | yes (`sprayDriftGeometryForField`, `applySprayDriftComplaints`) | source-verified |
| 30 m water setback gate enforced on spray / manure | **yes** — `spray_field` refuses with `WATER_SETBACK_VIOLATION`; manure/irrigation breach files a runoff complaint (`NC-H1`) | source-verified + committed-artifact (regression tests) |
| Field distance vs water-body catalog distance | **catalog authoritative**; a field distance only overrides when itself inside the 30 m gate (`NC-M1`) | source-verified + committed-artifact (regression tests) |
| Standing → default price/terms for the water body | **no** — NAV/conduct-only by design; opt-in spray pricing (`NC-M2`, documented in `lat.md/community-welfare.md`) | source-verified |
| Bare `neighbour-creek` reputation read | **resolves persisted standing** via `resolvedId: neighbour:neighbour-creek` (`NC-M3`) | source-verified + committed-artifact (regression tests) |
| Observation `waterBody` flag | **present** on `externalities.neighbours[]` (`NC-M5`) | source-verified + committed-artifact (regression tests) |
| Repeat/second-season persistence | source-verified (standing not reset by tick) | source-verified |
| Runtime dispatcher probe | not performed | — |

## Entity stage coverage (section 3 of the prompt)

| Prompt stage | Covered in |
|---|---|
| 1. Identity and catalog | [01-exposed.md](01-exposed.md) |
| 2. Discovery and interaction | [02-reachable.md](02-reachable.md) |
| 3. Standing and effect | [03-executed.md](03-executed.md) |
| 4. Spatial and setback interaction | [04-effective.md](04-effective.md) |
| 5. Reputation consequences | [05-observable-recoverable.md](05-observable-recoverable.md) |
| 6. Observation and alerts | [05-observable-recoverable.md](05-observable-recoverable.md) |
| 7. Failure modes and recovery | [05-observable-recoverable.md](05-observable-recoverable.md) |
| 8. Profit, invariants and repeatability | [06-settled-durable.md](06-settled-durable.md), [07-repeatable-economical.md](07-repeatable-economical.md) |

## Report contents

- [verification.md](verification.md) — anchor matrix and method
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes, regressions
- [01-exposed.md](01-exposed.md)
- [02-reachable.md](02-reachable.md)
- [03-executed.md](03-executed.md)
- [04-effective.md](04-effective.md)
- [05-observable-recoverable.md](05-observable-recoverable.md)
- [06-settled-durable.md](06-settled-durable.md)
- [07-repeatable-economical.md](07-repeatable-economical.md)

## Gate classification

| Gate | Classification | Reason |
|---|---|---|
| Exposed | **pass** | one registry entry per tool, correct phase/domain, provider-visible, schemas admit handler args |
| Reachable | **pass** | `get_community`/`get_reputation`/`get_drift_risk` ungated; complaints reachable via spray settlement/`file_complaint` |
| Executed | **pass (source)** | handlers mutate persisted `state.neighbours` and `state.reputation.counterparties['neighbour:…']`; every standing write mirrors the graph |
| Effective | **pass** | drift geometry and complaint chain effective; 30 m water-setback gate enforced on spray and manure/irrigation (`NC-H1`) with catalog-authoritative distance (`NC-M1`) |
| Observable and recoverable | **pass** | observations/status expose standing, distance, band and `waterBody`; bare `get_reputation` resolves the persisted row (`NC-M3`, `NC-M5`) |
| Settled and durable | **pass (source)** | NAV conduct bucket reads persisted standing; invariants validate; tick does not reset standing |
| Repeatable and economical | **pass on repeatability; economics source-derived** | second-season standing persistence is source-derived; fixed-seed runtime probe not executed |
