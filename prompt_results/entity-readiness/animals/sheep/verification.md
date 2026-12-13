# Verification - sheep

## Method

Source-first, per the re-run rules:

1. Read every non-test Markdown file directly under `lat.md/` (no `tests/**`, no
   `.cache/**`), plus root `README.md` and `CHANGELOG.md`. `lat.md/agent-readiness.md`,
   `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`,
   `tool-plumbing.md`, `tools.md` and `navigation.md` do not exist in this checkout,
   so the current map came from `livestock.md`, `livestock-systems.md`,
   `nutrient-herd-detail.md`, `catalog*.md`, `weather.md`, `scheduler.md`,
   `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`,
   `tool-domains.md`, `simulation.md`, `scoring.md` and `invariants.md`.
2. Resolved each named symbol in `src/farmbench/**` with search/read tools, then
   followed callers upward to the registered tool, the dispatcher, the tick and the
   ledger/invariant.
3. Recorded the persona (seed `7`, `realism_v1`, default opening, 365 days) without
   running it.

## Verified (source-verified)

- Catalog: `sheep` loads with units 8-80, 25,000 c/head, hay/sheep-mineral ration,
  lamb/wool/manure products, 147 d gestation; ids unique; facility species resolved.
- Acquisition: 8-head minimum, 80-head species cap, structure headroom, cash check,
  balanced ledger, purchase movement, no minting on refusal.
- Housing/grazing: cap as welfare/heat/ammonia denominator, paddock rest/rotation,
  overstock condition/mortality, 120-day shear relief.
- Ration: hay + sheep-mineral complete; `mineral-mix` forbidden and refused unless
  `allowHazard`; copper dose curve, 20 % mortality share, 112-tick withdrawal,
  5,000 + 750/head vet; pre-feed copper alert.
- Weather/thermal: heat intake 32-38 C, humidity deepening, shorn share 0.5,
  flystrike 0.4/0.15, cold wind-chill notices.
- Health: treatment/withdrawal helpers, SEIR progression, welfare index, paid vet.
- Breeding: ewe 240 d/BCS 2.5/147 d, 1.5-litter accumulator, year-crossing gestation,
  dystocia from sire EPD, advisory selection/inbreeding.
- Products: one wool clip per year (`WOOL-<year>-<herd>`), state-derived fleece
  grade, state-derived sheep carcass grade, sale gate before head removal.
- Cull/pricing: `lame_ewe` class from persisted state, caller cannot upgrade.
- Manure: 1 kg/head/day accrual, Night handling wage, application/storage tools,
  mass-conservation invariants.
- Death: proportional head/value removal, deadstock gate, disposal.
- Scoring/invariants: livestock in the canonical tick order, NAV herd bucket,
  Night invariant hub, year roll.

## Not verified (and why)

- **Runtime behavior: not re-probed.** No dispatcher probe, no live model provider,
  no `bun test`, no full check chain (re-run rules). Every "works" claim above is a
  source claim, not an execution result.
- **Economic viability:** no fixed-seed 365-day sheep run was executed; catalog
  prices are provisional.
- **Committed artifacts:** none were regenerated or treated as current proof; no
  prior report was used to establish a finding's status.
- **Prior-run caveats:** SH-04 (pre-purchase siting) and SH-08 (lifespan advisory)
  recur here as SHP-08 and SHP-22, re-derived from source rather than inherited.

## Commands deliberately not run

`bun test`, `bun run check`, `farmbench run`, `farmbench smoke`, any dispatcher or
provider probe, `lat check` on the project graph (the audit did not modify
`lat.md/`).
