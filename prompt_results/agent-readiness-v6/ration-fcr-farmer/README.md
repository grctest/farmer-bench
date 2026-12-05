# Ration-and-FCR farmer — audit (prompt 49)

Scope: narrow feed-efficiency strategy over a 365-day season through the public tool surface only. Source mounted at `/workspace/farmer-bench`; audit method manual read/grep/`lat_locate` only. **No bash, tests, lint, typecheck, `lat check`, scripts or providers were run; runtime was NOT re-probed.** Every material claim is labelled **source-verified** (current code read), **committed-artifact** (README/CHANGELOG prose), **historical** (prompt §6 notes / prior IDs), or **not probed**. Prior IDs RF-01/RF-03/RF-06/RF-07 are historical labels only and were re-derived below.

Recorded context (illustrative, not executed): fixed seed `--seed 1` suggested by prompt, single ruleset (README: no `--ruleset`, former `realism_v1` physics are baseline) — **committed-artifact** `README.md:13`; opening scenario/active domains not instantiated; horizon 365 days / four phases (`M/A/E` + Night + `R`).

## Verdict

| Axis | Result |
|---|---|
| Overall | **Partially functional** (source-verified) |
| Technical support | **Partially supported** — feed→Night gain/yield loop is live; orientation observability, water sizing, hazard breadth and idempotency are partial |
| Economic viability | **Not demonstrated / not verifiable in this audit** — source-only; generic reference seeds 1–3 are unprofitable in committed prose (`README.md:3`) but that driver is crop/layer, not this persona, so it neither proves nor disproves ration-farmer profit |

## Index (one doc per §3 stage)

1. [01-orientation.md](01-orientation.md) — `get_herd_status`, `manage_livestock inspect/reserves/growth_curve`, `get_winter_ration`
2. [02-mix-design.md](02-mix-design.md) — `order_input`, `mix_tmr`, `manage_livestock action=feed`, `evaluateRation`
3. [03-weather-adjustment.md](03-weather-adjustment.md) — `water`, `manage_water`/`manage_water_ops`, `sizeWater`, freeze, `repair_infrastructure_asset`
4. [04-delivery-discipline.md](04-delivery-discipline.md) — integer-kg debit, sequential shares, bunk, sorting waste, transition penalty
5. [05-growth.md](05-growth.md) — `growth_curve` vs `advanceHerdForTick`/`advanceHerdDetail`, FCR baselines
6. [06-hazards.md](06-hazards.md) — `moldRisk`, minerals, copper, sale-gate parity
7. [07-profit.md](07-profit.md) — purchases, losses, settlement, NAV, second cycle

Plus: [findings-and-fixes.md](findings-and-fixes.md) (severity-ranked, exact fix + positive/negative regression per finding), [verification.md](verification.md) (trace checklist, no runtime run).

## Headline (source-verified)

- Live loop exists: `TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:584`, duplicate-name throw at `:645`) → `availableToolsForState` (`:745`, `mix_tmr` livestock-gated `:732-742`) → `manageLivestock`/`feedLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:489`) → persisted `herd.feedLot` → Night `advanceHerdForTick` (`src/farmbench/engine/livestock-tick.ts:717,809`) → `herdDiscipline` (`src/farmbench/engine/livestock-husbandry.ts:173`) consuming `evaluateRation`, `rationSwitchPenalty`, `assessBunkSpace`, `sizeWater`.
- `evaluateRation` is **not** response-only: Night gain/yield multipliers consume it (husbandry `:291-325`). RF-06/RF-07/RF-01 prompt notes are therefore substantially resolved in current source; RF-03 hazard breadth remains narrow.
- Top defects: caller-forged water quality in `waterLivestock test`, no handler idempotency key on `feed`, ration completeness not re-readable after the feed response, trough undersizing only dings health (not intake/gain), dead `feedForGainKg` helper.
