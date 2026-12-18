# Verification record — manure lagoon

## Method and constraints

- Source-first static audit of the **current** codebase at `/workspace/farmer-bench`.
- **No tests or test commands were run** (no `bun test`, no check chain, no CI).
- **No subagents, nested helpers, or live model provider calls** were used.
- **No fixed-seed dispatcher probe** was run (operator authorization not given). Runtime behavior was **not re-probed**; all runtime claims are withheld.
- **No source, test, catalog, config or `lat.md/` file was modified.** Only report markdown under `prompt_results/entity-readiness/manure/lagoon/` was written.
- The prior report in the target folder and the prompt's "Current implementation notes" were treated as **historical** leads; current status was re-derived from `src/`.

## Evidence frame (recorded, not executed)

- Fixed seed: `1`.
- Ruleset: `standard`.
- Opening scenario: default.
- Horizon: 365 days, four phases/day (1,460 ticks).
- Persona: agent responsible for one `lagoon` for a full season.

## Labels

- **source-verified** — derived by direct reads of current `src/` (and non-test `lat.md/` docs, `README.md`, `CHANGELOG.md`).
- **committed-artifact** — dated evidence in the repo (e.g. `docs/reference/scripted-year-baseline.json`); used only as historical context, not as proof of today's behavior.
- **historical** — prior audit text and the prompt's post-remediation notes.
- **runtime-probed** — **not used anywhere in this report.**

## Source files inspected (non-exhaustive)

Design docs (all non-test `lat.md/*.md` relevant to the entity plus root docs): `environmental-systems.md`, `compliance-trade.md`, `finance-night.md`, `land-water.md`, `crops.md` (context), `livestock-systems.md` / `nutrient-herd-detail.md` (context), `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md` (context), `README.md`, `CHANGELOG.md`.

Engine: `manure-storage.ts`, `manure-management.ts`, `manure-application.ts`, `waste-system.ts`, `soil-amendments.ts`, `finance-system.ts`, `compliance.ts`, `tick.ts`, `ledger.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `scoring.ts`, `scoring-nav-helpers.ts`, `livestock.ts`, `livestock-tick.ts`, `lifecycle-chains.ts`, `state/invariants.ts`, `state/invariants-extra.ts`, `state/manure-invariants.ts`.

Tools: `registry.ts`, `registry/manure.ts`, `registry/manure-storage.ts`, `registry/compliance.ts`, `registry/operations.ts`, `registry/field-work.ts`, `registry/w3-read-tools.ts`, `registry/scheduler.ts`, `registry/storage.ts`, `registry/clock.ts`, `input-schema-fallbacks.ts` (+ committed JSON), `tool-codes.ts` (context).

## Load-bearing facts re-derived (all source-verified)

| Claim | Source |
|---|---|
| lagoon overflow fine 18,000¢; pit 12,000¢; stockpile 8,000¢ | `manure-storage.ts:89-93` |
| lagoon registration cost 0.8¢/kg | `manure-storage.ts:318-324` |
| `MAX_MANURE_FACILITIES=12`, `MAX_COMPOST_WINDROWS=12`, `MAX_MANURE_HAULS=24`, turns 3, cure 60 d, finished share 0.55 | `manure-storage.ts:102-113` |
| Night fill path live | `finance-system.ts:48,186` |
| Setbacks 30/30/90 m and 200/50/800 ft | `manure-application.ts:560-579` |
| MMP 500 AU; construction review 1,000 AU; lagoon AU feeds both | `manure-management.ts:17,45-56,63-76,238-249`; `compliance.ts:574` |
| Construction-review notice enables `file_report` | `observe-alerts.ts:4513-4515` |
| Scouting + observation expose facility fill/days-to-full | `tools/registry/field-work.ts:973-985`; `observe.ts:3847-3901` |
| Invariants import cap constants (no hardcoded caps) | `state/manure-invariants.ts:8-10,358-361`; `state/invariants-extra.ts:71-73,1398-1401` |
| Junk caller values ignored/echoed | `tools/registry/manure.ts:325-338,453-495,540-576` |
| NAV includes facility + MMP liability once | `scoring.ts:789-796,835-837`; `scoring-nav-helpers.ts:46-74` |

## Limits

- No 365-day run proves terminal-state reachability, realized mass balance across the year boundary, or entity profitability. Economics are reported as **not verifiable**; generic reference profitability is not attributed to the lagoon.
- Guard firing frequency (overflow episodes, inspection lottery, deadlines) is derived from code paths only; no seed was executed.
- The lifecycle-duty tool hint (F-01) and spreader-capacity scope gap (F-02) are static findings; their user impact was not runtime-measured.
