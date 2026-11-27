# Stone-bruise-rock-ingestion farmer — agentic readiness audit (v2)

This folder audits whether an agent playing **one narrow sales lens** — stone load docks root-crop value and an untrapped rock bills repair and downtime — can run a full 365-day season through FarmBench's public tool surface. The persona reads stone load before harvest, picks stones or engages a rock trap, and checks that bruise dockage and repair downtime both hit cash. It does not audit general soil physics, tillage or herd nutrition.

## Scope and method

- Grounded in the non-test `lat.md` docs, especially [[lat.md/enterprise-economics]], [[lat.md/crops]], [[lat.md/machinery-labor]], plus [[lat.md/validity]], [[lat.md/validity-evidence]], [[lat.md/marketing-channels]], [[lat.md/events-markets]], [[lat.md/catalog-domains]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]] and the root `README.md`.
- Every section-4 symbol was opened in current source: `stoneBruiseDockagePct`, `rockIngestionOutcome`, `crop-completion.ts` wiring, `buildObservation`/`input-schema-fallbacks.*`, plus all helpers the docs name. All callers across `src/` and `tests/`, dispatcher routes, work-order settlement and the nightly systems were traced. No live model provider was invoked.
- A fixed-seed (`--seed 1`) probe was attempted; the shared 9p mount injected `EIO reading ...` for every `bun` CLI file on every retry. No probe result is claimed. Evidence is source-verified plus `docs/reference/scripted-year-baseline.json`. Runtime unreproducibility is recorded as F-09.

## Verdict

**Partially ready.** Stone load is now seeded into the opening field and the dockage/rock helpers are genuinely called at harvest, with real cash debits for damage. But the persona's mitigation loop is still broken: the rock trap has no public writer, the newly added `applyHarvestDowntime` writes only `readyTick` without `outOfService`, so no capacity gate blocks work; dockage is squared into book value and masked by the market floor. The agent cannot perceive or control the value it is being docked for.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | `stoneLoad` now in `FieldObservation`; no rock-risk band, trap state or alert. |
| 2. Stone scoring | [stage-2-stone-scoring.md](stage-2-stone-scoring.md) | Dockage computed and applied at harvest; seeded stone source exists. |
| 3. Dockage at sale | [stage-3-dockage-at-sale.md](stage-3-dockage-at-sale.md) | Dockage is double-applied to book value and masked by the market floor. |
| 4. Rock ingestion | [stage-4-rock-ingestion.md](stage-4-rock-ingestion.md) | Two damage postings now fire; trap remains unreachable and machine condition unchanged. |
| 5. Downtime | [stage-5-downtime.md](stage-5-downtime.md) | `readyTick` is written but no availability gate reads it; downtime is still a no-op. |
| 6. Wiring | [stage-6-wiring.md](stage-6-wiring.md) | Helpers are wired into `crop-completion`; dead grading helpers and NAV lens remain. |
| 7. Mitigation payoff | [stage-7-mitigation-payoff.md](stage-7-mitigation-payoff.md) | `stone_pick` reachable via generic work order; trap mitigation cannot be chosen. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Real cash/NAV paths, but no stone-vs-clean counterfactual artifact. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-09 with exact file/symbol fixes. |

## Cross-cutting facts

- `initialStoneLoadForTexture` (`src/farmbench/engine/soil-grading.ts:147-159`) now has a production caller in the opening-scene builder at `src/farmbench/engine/scenario.ts:442-445`; `stone_pick` is a valid work-order operation (`src/farmbench/engine/scheduler/work-orders.ts:28`) applied at `src/farmbench/engine/crop-operations.ts:1182`. [[lat.md/enterprise-economics#Varieties and soil grading]]
- `stoneBruiseDockagePct` (`soil-grading.ts:179-182`) is live at `src/farmbench/engine/crop-completion.ts:911-912`; `rockIngestionOutcome` (`src/farmbench/engine/harvest.ts:290-301`) is live at `crop-completion.ts:967-974`.
- `applyHarvestDowntime` (`harvest.ts:304-321`) sets only `readyTick` (`crop-completion.ts:977-982`); availability gates check `outOfService`/`machineGrounded` (`src/farmbench/tools/registry-work-order-activation.ts:113-118`, `src/farmbench/engine/scheduler/capacity.ts:63-64`) and `machineGrounded` checks only condition (`src/farmbench/engine/machinery.ts:382-384`). [[lat.md/machinery-labor#Machinery wear]]
- No tool writes `rockTrapEngaged` or `machine.rockTrap.engaged`; the only production reader is `crop-completion.ts:968-972`, and `input-schema-fallbacks.json` has no `rockTrap` key. [[lat.md/tool-domains#Schema fallbacks]]
- Dockage is applied to both `settledValueFactor` (`crop-completion.ts:1087-1095`) and harvested quantity (`:1103-1108`), so `harvestToInventory` book value carries a squared haircut; `settledLotPriceCents` can restore the market floor for a non-discount grade (`src/farmbench/engine/market-sale-paths.ts:164-179`).
- `FieldObservation.stoneLoad` (`src/farmbench/engine/observe.ts:142`) is populated at `src/farmbench/engine/observe-views.ts:1174`; no stone/rock alert or profit opportunity exists in `observe-alerts.ts`/`profit-opportunities.ts`. [[lat.md/tools#Observations]]
- `docs/reference/scripted-year-baseline.json:14-44`: seed 1 −470,673 cents (`profitable:false`), seeds 2/3 +883,993/+1,511,275; one harvested crop lot, no stone scenario. [[lat.md/validity-evidence#Baselines]]

## Probe note

The fixed-seed probe was blocked by shared-mount EIO on random CLI files; no runtime result is reported. All findings rest on source-verified caller chains and the committed artifact.
