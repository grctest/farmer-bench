# Stage 5 — Pivot C: exit or re-scope

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Partially functional** (F15-02, Medium).

## Scope

`cancel_work_order`, `terminate_crop`, `terminate_intercrop`, `terminate_land_enterprise`, `fire_worker`, `sell_machine`, `retire_enterprise`; verify sunk costs, wages, lease obligations, asset disposal, crop/lot effects and domain deactivation.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All exit tools registered once with real actions. | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`; `intercropping.ts`; `land-enterprises.ts` | source-verified | Pass |
| Reachable | Enterprise presence and domain state gate the exit tools. | `registry.ts#availableToolsForState`; `active-domains.ts#activeDomains` | source-verified | Pass |
| Executed | Most exits mutate or remove records; `retire_enterprise` clears arrays. | `diversification.ts:621-754` | source-verified | Partial |
| Effective | Livestock/apiary retirement clears records but does not settle linked inventory, work orders, contracts or cash (F15-02). | `diversification.ts:641-674`; comparable `engine/bees.ts` settlement | source-verified | Fail (F15-02) |
| Observable / recoverable | `NOT_FOUND` on absent target; no specific disclosure of unsettled balances. | `diversification.ts:641-674` | source-verified | Partial |
| Settled / durable | Energy/digester branches post decommission cash; livestock/apiary branches do not settle. | `diversification.ts:675-754` | source-verified | Partial |
| Repeatable / economical | Repeat retirement rejected `NOT_FOUND`; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** seven exit tools; `retire_enterprise` accepts `target=livestock|apiary|energy|digester`.
- **Registration / availability predicate:** target presence required.
- **Handler:** livestock branch sets `livestock: []` (649); apiary branch clears hives/seams and marks contracts `settled` with `fulfilledColonies: 0` (658-673).
- **Engine mutation:** record removal only; no inventory/work-order/contract/cash settlement on those branches.
- **Scheduler / Night caller:** no settlement caller invoked by those branches.
- **Persisted state / invariants:** arrays cleared; invariant checks do not recover postings.
- **Observation / alert:** result data reports `retired` count only.
- **Ledger / NAV / settlement:** energy branch posts decommission cash (697-716); livestock/apiary branches post none.

## F15-02 (Medium) — retirement without settlement

`diversification.ts:641-674` clears livestock/apiary records without liquidating lots, cancelling work orders/contracts, or posting cash; apiary contracts are stamped `settled` without the booking-fee settlement used by the live path in `bees.ts`. Fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Positive path (proposed, not executed after fix)

Retire a flock holding a wool lot and active work session; assert inventory, work orders, contracts and cash settle once.

## Negative / guard path

Retire twice; assert `NOT_FOUND` on the second call with no duplicate posting or residual NAV.

## Findings raised in this stage

- **F15-02 (Medium)** — source-verified.

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/systems.ts#createStandardSystems`, `src/farmbench/engine/scheduler/carry-over.ts#setResumeConditions`, `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision`. Historical stage analysis above is retained; no runtime probe was run.
