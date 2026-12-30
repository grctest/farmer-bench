# Prompt: The welfare-premium farmer

Audit report for `prompts/scenario-prompts/50-welfare-premium-farmer.md`.
Re-derived from the current tree on 2026-12-29. Source-first: design docs under
`lat.md/` were read first, then the registry and engine were traced from
`TOOL_REGISTRY` downward.

## Run record

| Field | Value | Evidence |
|---|---|---|
| Fixed seed (intended) | `--seed 1` | recorded intent; no probe executed (see below) |
| Ruleset | `realism_v1` (the only `RulesetId`) | `src/farmbench/engine/state/advanced-systems-state.ts#RulesetId` — source-verified |
| Opening scenario | canonical `buildStartingState` (one field, one layer herd `H-001` 60 head, $100,000 cash, `layer-ration` L-002 2,000 kg, `straw-bedding` L-003 1,000 kg, diesel L-001, spare-parts L-004) | `src/farmbench/engine/scenario.ts#LIVESTOCK` (60 layers) — source-verified |
| Active domains at opening | crops, finance, machinery, infrastructure, livestock (layer ×1), inventory, markets | `scenario.ts#buildStartingState` — source-verified |
| Horizon | 365 days / 4 phases per day (`M/A/E/N`) = 1,460 ticks | `MONTH/PHASE` clock — source-verified |
| Runtime probe | **not executed** — no operator authorization granted for a fixed-seed dispatcher probe | not re-probed |

## Verdict

**Partially functional** (source-only; runtime behaviour not re-probed).

- **Technical support** — *partially functional*. The welfare tech tree is
  wired end-to-end for the premium persona: welfare index → band → premium
  multiplier and processor welfare floor all derive from one persisted score
  (`herdWelfare`); care ledgers, housing capacity, stocking pressure, calving
  dystocia, shearing, transport welfare, the authoritative sale gate and
  receivable settlement all have live callers. Two material gaps remain: the
  `cull_livestock` outlet ignores the welfare and procedure multipliers, and
  the premium price band is modest (max ×1.075 at a reachable score of 98).
- **Economic viability** — *not established*. No fixed-seed 365-day probe was
  run. Source arithmetic bounds the persona's accessible uplift to
  ≈ ×1.075 (welfare multiplier ceiling) × ×1.03 (procedure multiplier) = ×1.107
  on live-head sales; processor listings additionally require score ≥ 50.
  Seed-1 profitability is unverified.

## Report contents

- [verification.md](verification.md) — method, evidence classes, symbol checks
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regressions
- [01-orientation.md](01-orientation.md)
- [02-care-ledgers.md](02-care-ledgers.md)
- [03-housing-stocking.md](03-housing-stocking.md)
- [04-husbandry.md](04-husbandry.md)
- [05-transport.md](05-transport.md)
- [06-premium-settlement.md](06-premium-settlement.md)
- [07-profit.md](07-profit.md)

## Evidence classes used

Every material claim is labelled **source-verified**, **committed-artifact**,
**runtime-probed**, or **historical**. This pass made no `runtime-probed`
claims and used no committed artifacts for current status; every status claim
below is `source-verified`.

## Stage verdicts at a glance

| Stage | Verdict | Main gap |
|---|---|---|
| 1 Orientation | Partially functional | premium band arithmetic ceiling ×1.075; `farmMeetsWelfareStandard` gates only certification |
| 2 Care ledgers | Functional (source) | `husbandry_task shear` swallows `ALREADY_SHEARED` (Low) |
| 3 Housing & stocking | Functional (source) | stale mammalian bedding not scored (WP-08, Low) |
| 4 Husbandry | Functional (source) | `pen_cleaning` double health credit (Low) |
| 5 Transport | Partially functional | caller-attested `transport`/`transportHours` on live sale + auction |
| 6 Premium settlement | Partially functional | `cull_livestock` welfare-blind; procedure multiplier not at every outlet |
| 7 Profit | Partially functional | no runtime season probe; welfare ceiling modest |
