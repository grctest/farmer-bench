# Stage 4: Failure — tile-drainage-farmer

## Stage verdict

Partially functional (Medium M-63-1)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | `repair_tile` + blowout notice + `activate_work_order` | source-verified |
| Reachable | Blowout seam, cash, machine/operator | source-verified |
| Executed | Auto-queued unbound `construct/repair_tile` order | source-verified |
| Effective | Engine-derived repair cost; direct tool posts once | source-verified |
| Observable | Blowout alert names `repair_tile` | source-verified |
| Settled | Cash/ledger once on completion | source-verified |
| Repeatable | `repairPending` suppresses duplicate rolls | source-verified |

## Trace (source-verified)

A storm blowout creates a notice and an unbound repair work order (`agronomy-field-weather.ts:182-195`). The agent must supply machine+operator via the generic `activate_work_order`, or call `repair_tile` directly; no `repair_tile` activation alias exists. While pending the order suppresses further blowout rolls.

## Positive path

A blowout order bound to an owner reaches completion with one engine-derived debit.

## Negative / guard path

With no free machine the order remains pending with drainage throttled and no double charge (M-63-1).

## Exact source symbols

- `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`
- `engine/tile-drainage.ts#stormTileBlowoutProbability#applyTileBlowout#tileBlowoutRepairCostCents#repairTileBlowout`
- `tools/registry-work-order-activation.ts#activateOperationWorkOrder`
- `tools/registry/infrastructure.ts#repair_tile`

## Stage finding

**M-63-1 (Medium):** unbound auto-repair order, no activation alias.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/agronomy-field-weather.ts#blowoutProbabilityForField`, `src/farmbench/engine/soil.ts#slopePctForField`.
Changed files: `src/farmbench/engine/agronomy-field-weather.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/soil.ts`. Historical stage analysis above is retained; no runtime probe was run.
