# Small-ruminant sheep / lamb farmer — agent-readiness v6 audit

Scenario prompt: `prompts/scenario-prompts/12-small-ruminant-sheep-lamb-farmer.md`
Audit root: `prompt_results/agent-readiness-v6/small-ruminant-sheep-lamb-farmer/`
Mode: **source-only** (operator constraints: no tests, no full check chain, no live model
provider, no fixed-seed dispatcher probe). Every material claim below is labelled
`source-verified`, `committed-artifact`, `historical`, or explicitly `not re-probed`.

Note: the referenced `/tmp/opencode/audit-run-instructions.md` was not present in this
environment; this audit follows the instructions embedded in the scenario prompt itself
(sections 1–6).

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The sheep / small-ruminant branch is
  registered, phase-gated and state-gated, and most of the loop has live handlers and
  shared engine authorities in current source: buy, pasture assign/rotate/graze, species
  chores, routine procedures, mustered herd-work, FEC-directed drench, wool clip, product
  and live/cull/processor sale, predation and barn hygiene, Night wiring and observation.
  But the species growth authority omits sheep entirely, so a bought flock never ages and
  never gains weight; the weaning and `process_livestock` lamb chain is therefore
  permanently unreachable. Several outlets also disagree on sheep value (live weight,
  flat per-head processor price, wool priced from carcass weight).
- **Economic result: Not established (and doubtful as a growth enterprise).** No
  sheep-only fixed-seed margin exists in the repository, and no run was executed. The
  committed scripted reference year is a mixed farm and is unprofitable on all three
  published seeds (`committed-artifact`: `lat.md/validity-evidence.md#Baselines`:
  −23,045,970 / −27,508,202 / −16,597,981 cents). A source-derived arithmetic sketch
  (see `07-sale-and-profit.md`) is loss-making for a growth-based flock at published
  constants: the only material revenue is per-head processor money that does not depend
  on a lamb ever growing. Neither generic reference profitability nor one seed
  establishes persona profitability.

## Persona configuration (declared, not executed)

| Knob | Value | Basis |
| --- | --- | --- |
| Seed | `7` (declared) | Chosen for the record only; **no run executed** |
| Ruleset | `realism_v1` | Source-fixed: `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Livestock detail | `individual` | Source-fixed default: `src/farmbench/engine/run-config.ts#resolveLivestockDetail` |
| Opening scenario | standard opening (40 ac field `F-001`, 10,000,000c cash, layer herd `H-001`) | `src/farmbench/engine/scenario.ts#buildStartingState` |
| Enterprise | sheep flock (+ guardian-dog herd); buys hay/silage/sheep-mineral/feed; no cows, pigs, bees or crop-for-sale | Persona prompt §2 |
| Horizon | 365 days / 1,460 ticks | `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR` |

## Index

| Document | Contents |
| --- | --- |
| [01-orientation.md](01-orientation.md) | Stage 1: discovery reads, status tools, due-date visibility |
| [02-acquisition.md](02-acquisition.md) | Stage 2: buy sheep / guardian dog, feed, pasture, housing |
| [03-registration-and-chores.md](03-registration-and-chores.md) | Stage 3: species detail registration and chore actions |
| [04-routine-procedures.md](04-routine-procedures.md) | Stage 4: direct procedures vs mustered herd-work days |
| [05-health-and-shearing.md](05-health-and-shearing.md) | Stage 5: vaccine, treat, FEC/drench, wool clip |
| [06-predation-and-pasture.md](06-predation-and-pasture.md) | Stage 6: predation controls, guardians, paddock rotation |
| [07-sale-and-profit.md](07-sale-and-profit.md) | Stage 7: product / live / auction / processor outlets, margin sketch |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | Named-symbol verification ledger |

## Evidence legend

- **source-verified** — read directly in current source at the cited file/symbol.
- **committed-artifact** — from committed docs/artifacts (`lat.md/`, `docs/reference/`, tests).
- **historical** — from an earlier audit; used only as a lead, re-checked against source.
- **runtime-probed** — none. No dispatcher probe was authorized or performed.

No source, test, catalog, configuration or `lat.md/` file was modified by this audit.
