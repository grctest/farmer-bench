# Chicken farmer — agentic readiness audit (v5)

## Bottom line

The narrow chicken persona is **not fully functional**. The public layer/broiler loop is exposed and can advance through a complete 365-day season, but current code contains money-mint paths, livestock-value corruption, unsafe food-safety behavior, unwired husbandry dynamics, and no profitable seed-1 poultry-only result in the tested strategies.

The v4 registration-blackout finding is fixed: a registered mature opening flock now receives a laying batch and produces eggs. That fix does not make the persona ready; v5 probes found new and residual defects downstream.

## Scope and method

- Scope follows `prompts/01-chicken-farmer.md`: orientation, acquisition, setup, daily care, health/breeding, production, harvest/sale, and profit for layers/broilers only.
- Read every non-test Markdown file directly under `lat.md/`, plus root `README.md`; did not read `plans/`, `deferred/`, `lat.md/tests/**`, or `lat.md/.cache/**`.
- `lat search` returned no results, so findings were grounded in direct document reads and current source.
- Formed current-source findings before consulting `agent-readiness-v4/chicken-farmer/`; then checked targeted v3/v2 history for prior-finding status.
- Runtime used fixed seed `1` through `createRun` → `createSession` → `invokeTool`, with `advance_one_day`/`end_phase`. No live model provider was called.
- The workspace 9p mount intermittently returned `EIO`; runtime therefore used `/tmp/opencode/farmer-bench-runtime`. All 27 cited source modules were SHA-256 matched against the current workspace copy before the run. No repository source, tests, catalogs, configuration, or `lat.md/` files were modified.
- Existing focused suites: **92 pass, 0 fail** across 11 poultry/schema/sale/health/care files.
- Repository-wide lint could not complete because Biome hit workspace `EIO`; `tsc --noEmit` failed on existing dependency/type-resolution errors (including missing `@sinclair/typebox` `Type` exports); `lat check` could not complete because directory scans hit workspace `EIO`. These checks did not modify files and do not affect the completed runtime probes.

## Runtime evidence

All completed year probes ended at `yearIndex: 1, day: 1, morning, ticks: 1460`, with no harness errors.

| Strategy | Public path | Terminal cash | Terminal NAV | Profit | Result |
|---|---|---:|---:|---:|---|
| Registered 60-head layers, inventory-fed | `manage_livestock feed/water/collect`, `sell_product`, terminal processing | 9,423,199¢ | 18,309,854¢ | −2,824,146¢ | Unprofitable |
| Same plus daily `perform_species_chore collect_eggs` | Adds the advertised egg-count chore | 9,632,514¢ | 18,519,072¢ | −2,614,928¢ | Unprofitable; chore adds 17,460 eggs and 254,800¢ labor cost |
| `husbandry_task feed/water` | Generic care tasks instead of inventory feeding | 9,318,528¢ | 18,304,403¢ | −2,829,597¢ | Unprofitable; flock reached zero head |
| Four broiler hatchery/grow-out cycles | 2,000 eggs, 1,633 hatched, `send_to_processing` | 8,608,455¢ | 17,757,700¢ | −3,376,300¢ | Unprofitable; 1,233 head sold |

Opening NAV was 21,134,000¢. A process-and-sell broiler year was **not claimed as completed**: its first `meat-chicken` lot was rejected by the real seeded foreign-matter path, which is finding CF-26.

## Stage summary

| Stage | Exposed | Reachable | Functional | Discoverable/executable by a correct agent |
|---|---|---|---|---|
| 1. Orientation | Yes | Yes | Mostly | Poultry lever is visible; actionable hatch/place hints are incomplete |
| 2. Acquisition | Yes | Yes | Mostly | Birds/feed/housing work; movement paperwork and direct chick purchase are gaps |
| 3. Setup | Yes | Yes | Yes, with defects | All six `manage_poultry` actions work; multi-batch/cohort accounting is broken |
| 4. Daily care | Yes | Yes | Partial | Core care works; species chore mint, free feed, exact-ration starvation, unwired Night chores |
| 5. Health/breeding | Yes | Yes | Partial | Withdrawal gates work; parasite species gate is bypassed; shop is machinery-only |
| 6. Production | Yes | Yes | Partial | Rearing/light/molt work; only the first laying batch produces; placed chicks inherit wrong age/weight |
| 7. Harvest/sale | Yes | Yes | Partial | Eggs settle; processed meat/hens have traceability, double-removal, and value bugs |
| 8. Profit | Yes | Yes | No positive seed-1 result | Every completed tested strategy lost money |

## Findings at a glance

Severity totals: **3 Critical, 12 High, 5 Medium, 1 Low**.

Highest-priority open issues:

1. **CF-22** — `collect_eggs` mints eggs on broilers and outside laying/molt/feed state.
2. **CF-23** — `husbandry_task feed` creates feed inventory value without consuming stock or cash.
3. **CF-24** — scheduled sale of an already processed spent-hen lot removes additional live birds.
4. **CF-25/CF-30** — partial processing and mortality corrupt herd `valueCents`, inflating NAV.
5. **CF-26/CF-27/CF-33** — processed lots are untraceable, meat yield bypasses processor economics, and selling the final lot can become unavailable.
6. **CF-28/CF-29/CF-31/CF-32** — production and care accounting diverge from the documented poultry lifecycle.
7. **CF-35/CF-36** — bought flocks hit an under-discoverable certificate gate, and no tested seed-1 poultry year is profitable.

See `findings-and-fixes.md` for exact file/symbol fixes and the full prior-finding status table.

## Document map

- `stage-1-orientation.md`
- `stage-2-acquisition.md`
- `stage-3-setup.md`
- `stage-4-daily-care.md`
- `stage-5-health-and-breeding.md`
- `stage-6-production.md`
- `stage-7-harvest-and-sale.md`
- `stage-8-profit.md`
- `findings-and-fixes.md`
