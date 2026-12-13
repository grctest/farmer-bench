# Verification - dairy cow

## Method

Source-first, per the re-run rules:

1. Read every non-test Markdown file directly under `lat.md/` (no `tests/**`, no
   `.cache/**`), plus root `README.md` and `CHANGELOG.md`. The named
   `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`,
   `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` do not
   exist in this checkout; the map came from `livestock.md`, `livestock-systems.md`,
   `nutrient-herd-detail.md`, `compliance-trade.md`, `weather.md`, `scheduler.md`,
   `machinery-labor.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`,
   `catalog*.md`, `tool-domains.md`, `enterprise-economics.md`, `scoring.md` and
   `invariants.md`.
2. Resolved each named symbol in `src/farmbench/**`, then followed callers up to the
   registered tool, the dispatcher, the tick and the ledger/invariant.
3. Recorded the persona (seed `7`, `realism_v1`, default opening, 365 days) without
   running it.

## Verified (source-verified)

- Identity: `dairy_cow` loads with units 6-40, 200,000 c/head, 22 kg feed, 80 L water,
  25 product units, 25 kg manure, 283/305/60 cycle; 6-head minimum and 40-head cap.
- Genetics: `sire-dairy-001` EPDs exist; purchase banks catalog EPDs; the milk EPD
  moves peak yield through `dairyPeakYieldKgForHerd` with a ±10 % cap.
- Housing: freestall facilities, structure headroom, welfare index, tank physics
  (3/4/9 C, +3 C), parlor/robot gate, capacity cap when a tank exists.
- Ration: four-part TMR, dairy-specific yield and health penalties, water, heat,
  colostrum, ration-switch acidosis.
- Health: mastitis draw 0.004/0.008, SCC uplift, treatment/withdrawal, milk block
  reasons, HPAI 14-day milk hold, antibiotic-screen rejection.
- Breeding: 450 d/BCS 2.5/283 d, 60-day rebreed wait, 305/60 constants, 245-day live
  dry-off, 40->680 kg curve, 6.5 FCR fallback.
- Products: Wood curve, peak day ~57, components from persisted state, calibrated SCC
  bands, Class III base, lot grades.
- Cull/pricing: state-derived class, no caller upgrade, transport welfare.
- Manure: 25 kg/head/day, Night wage, application/storage tools, invariants.
- Death: proportional removal, deadstock gate, priced disposal.
- Scoring: livestock in the canonical tick, herd NAV bucket, Night invariants, year roll.

## Not verified (and why)

- **Runtime behavior: not re-probed.** No dispatcher probe, no live provider, no
  `bun test`, no full check chain (re-run rules). All success claims are source claims.
- **Economic viability:** no fixed-seed dairy year was run; the sign depends on the
  contested milk anchor (DC-03).
- **Committed artifacts:** none regenerated; prior reports were not used to establish
  current status.

## Commands deliberately not run

`bun test`, `bun run check`, `farmbench run`, `farmbench smoke`, any dispatcher or
provider probe, `lat check` on the project graph (the audit did not modify `lat.md/`).
