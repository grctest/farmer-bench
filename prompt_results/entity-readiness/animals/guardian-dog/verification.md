# Verification - guardian dog

## Method

Source-first, per the re-run rules:

1. Read every non-test Markdown file directly under `lat.md/` (no `tests/**`, no
   `.cache/**`), plus root `README.md` and `CHANGELOG.md`. The named
   `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`,
   `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` do not
   exist in this checkout; the map came from `livestock.md`, `livestock-systems.md`,
   `environmental-systems.md`, `spatial-realism.md`, `state-seams.md`, `invariants.md`,
   `weather.md`, `scheduler.md`, `machinery-labor.md`, `marketing-channels.md`,
   `finance.md`, `catalog*.md`, `tool-domains.md`, `enterprise-economics.md` and
   `scoring.md`.
2. Resolved each named symbol in `src/farmbench/**`, then followed callers up to the
   registered tool, the dispatcher, the Night tick and the ledger/invariant.
3. Recorded the persona (seed `7`, `realism_v1`, default opening, 365 days) without
   running it.

## Verified (source-verified)

- Identity: `guardian_dog` loads at 40,000 c/head, units 0-4, yard housing, cattle-grain
  feed, no products, 0.5 kg feed, 4 L water, 0.5 kg manure; 4-head cap refuses the
  fifth with `WORKING_DOG_LIMIT_EXCEEDED`.
- Housing: `HERD_HOUSING_CAPS.guardian_dog = 4`; missing entries would fall back to
  `100` safely; yard siting persisted and read by deterrence and welfare.
- Ration: no `SPECIES_RATIONS`/`SPECIES_GROWTH_CURVES` entry; `evaluateRation` returns
  complete; real feed/water consumption; manure accrual.
- Thermal: heat, humidity, wind chill, shelter relief; paid shelter persists.
- Health: treatments/withdrawal, disease, welfare, dead/stale dog -> zero deterrence;
  no breeding state can be created.
- Lifecycle: every breeding/wean/growth entry rejects the species.
- Chores: `walk_guardian_dogs` species chore (800 c, 7-day interval) stamps the
  predation seam; yard repair/water are paid; opt-in registration.
- Products: none through product/processor paths; the auction leak is GD-04.
- Manure: 0.5 kg/head/day, Night wage, application/storage, invariants.
- Death: proportional removal, deadstock gate, priced disposal, deterrence recomputed.
- Predation: `predationRisk` reads assigned dogs through `guardianWalkReduction`;
  assignment validates the dog; kill movements reach mortality and the ledger.
- Scoring: livestock in the canonical tick, herd NAV bucket, Night invariants, year roll.

## Not verified (and why)

- **Runtime behavior: not re-probed.** No dispatcher probe, no live provider, no
  `bun test`, no full check chain (re-run rules). All success claims are source claims.
- **Economic viability:** no fixed-seed paired zero-dog vs four-dog run was executed.
  The direction of the deterrence effect is source-verified; the magnitude is not.
- **Committed artifacts:** none regenerated; prior reports were not used to establish
  current status.

## Commands deliberately not run

`bun test`, `bun run check`, `farmbench run`, `farmbench smoke`, any dispatcher or
provider probe, `lat check` on the project graph (the audit did not modify `lat.md/`).
