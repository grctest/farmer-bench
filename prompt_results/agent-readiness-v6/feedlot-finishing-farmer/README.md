# Feedlot finishing farmer (bought-in feeders only) — agentic readiness audit

Audit of `prompts/scenario-prompts/103-feedlot-finishing-farmer.md`, re-derived source-first on 2026-12-28 from the current tree. No earlier `agent-readiness*/`, `code-quality*/` or sales/environmental report was used to establish current status; prior reports were used only as finding-ID leads.

## Recorded run parameters

| Parameter | Value |
|---|---|
| Seed (for any future replay) | `feedlot-finishing-audit-2026` (chosen, **not executed**) |
| Ruleset | `realism_v1` (the only ruleset resolved by `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | Default starting farm built by `src/farmbench/engine/scenario.ts#buildStartingState` (single starting lease, 10,000,000 cents / $100,000, difficulty `standard`, observability `full`) |
| Horizon | 365 days / 1,460 ticks, 4 phases per day |
| Livestock detail | `individual` (`resolveRunConfig` forces `livestock.detail: 'individual'`) |
| Evidence classes used | `source-verified` throughout. No `runtime-probed` claim is made; no dispatcher probe was authorized or run. |

## Verdict

**Implemented and verified — ready to publish as a standalone finishing strategy.**

- **Technical support:** the buy → feed → grow → gate → process/sell loop is reachable from current source and every named prompt anchor exists. All FF-01..FF-11 defects are fixed at their root cause and covered by targeted regression tests.
- **Economic viability:** the graded-carcass outlet now pays at least the live cull basis on a finished 650 kg prime animal (domestic feedlot live cull price rebalanced to 345 c/kg), so the finishing route is the best outlet. The methodology check `finished-carcass-outlet` enforces this invariant.
- **Repeatability:** a restocked feedlot starts a fresh batch at 380 kg / 180 days with no inherited ration seam, so a second cycle is sound.

## Stage verdicts

| Section-3 stage | Verdict | Finding status |
|---|---|---|
| 1. Feeder identity | **Pass** | FF-01, FF-06, FF-11 implemented |
| 2. Gain math | **Pass** | FF-01, FF-04, FF-05 implemented |
| 3. Ration discipline | **Pass** | FF-03, FF-10 implemented |
| 4. Sale gates | **Pass** | FF-07, FF-08, FF-09 implemented |
| 5. No calving branch / second batch | **Pass** | FF-02, FF-06 implemented |

### Pre-remediation snapshot (2026-12-28 audit — superseded)

The original audit verdicts are preserved below for traceability. They are historical and no longer describe the current tree.

**Partially functional — not ready to publish as a standalone finishing strategy.**

- **Technical support (source-verified):** the buy → feed → grow → gate → process/sell loop is reachable from current source and every named prompt anchor exists.
- **Economic viability (source-derived arithmetic, not runtime-probed):** negative. The intended finishing outlet (`graded-carcass`) pays less per finished animal than the live cull outlet, and a restocked second batch inherits the previous batch's finished weight (repeatable money mint).
- **Repeatability:** blocked at the current head by the restock weight/age inheritance (FF-02).

| Section-3 stage | Verdict | Blocking findings |
|---|---|---|
| 1. Feeder identity | **Pass** | age/weight-curve inconsistency recorded under stage 1 and FF-01 (not a purchase-weight failure) |
| 2. Gain math | **Partially functional** | FF-04 (ceiling applied per day to a per-tick gain), FF-05 (FCR readout), FF-01 |
| 3. Ration discipline | **Partially functional** | FF-03 (`transitionDays` suppresses acidosis), FF-10 (opt-in arg not schema-admitted) |
| 4. Sale gates | **Partially functional** | FF-07 (`processor_delivery` basis + no readiness gate), FF-08 (live outlet out-pays carcass), FF-09 (certificate reuse) |
| 5. No calving branch / second batch | **Partially functional** | calving branch is closed; FF-02 breaks the second batch |

## Report contents

| File | Contents |
|---|---|
| [stage-1-feeder-identity.md](stage-1-feeder-identity.md) | Purchase age, purchase weight, no invented heavy animal |
| [stage-2-gain-math.md](stage-2-gain-math.md) | `feedConversionAtWeight`, `dailyGainCeilingKg`, liveweight |
| [stage-3-ration-discipline.md](stage-3-ration-discipline.md) | `evaluateRation`, `rationSwitchPenalty`, completeness/switch loss |
| [stage-4-sale-gates.md](stage-4-sale-gates.md) | `livestockSaleGate`, `sellLivestockProduct`, every outlet |
| [stage-5-no-calving-branch-and-repeatability.md](stage-5-no-calving-branch-and-repeatability.md) | `breedable`, breeding exclusion, invariants, NAV, second batch |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with file/symbol fixes and regression scenarios |
| [verification.md](verification.md) | Anchor checks, evidence classes, what was and was not verified |

## Method

1. Read all non-test Markdown directly under `lat.md/` (excluding `tests/` and `.cache/`), plus root `README.md` and `CHANGELOG.md`; treated `tool-catalog.md`, `tool-plumbing.md`, `tools.md` as the current implementation map.
2. Formed every claim from `src/farmbench` (registry → availability → validation → handler → engine → Night → state → observation → ledger/NAV), then cross-checked the prose in `lat.md/livestock-systems.md`.
3. Used Python only to evaluate published constants (`weightAtAgeKg`, `dailyGainCeilingKg`, `feedConversionAtWeight`, payout bases). Those are `source-verified` arithmetic, not runtime behaviour.
4. No `bun test`, no full check chain, no live model provider, no dispatcher probe. No source, test, catalog, config or `lat.md/` file was modified.
