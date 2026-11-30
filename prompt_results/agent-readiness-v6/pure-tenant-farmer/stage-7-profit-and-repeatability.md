# Stage 7 — Profit and repeatability

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening (zero-owned-acre state not probed) · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Not verifiable** (economics); technical support partially functional (F20-01, F20-02, F20-03).

## Scope

Reconcile rent, inputs, labour, crop sales, liabilities and tenant NAV through day 365; test renewal or a second lease cycle without owned land. Separate technical support from economic viability.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All lease/farming/finance/NAV tools registered. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Pass |
| Reachable | Zero-owned-acre run constructible from opening/land state (not probed). | `state/opening-scenarios.ts#buildOpeningState`; `run-config.ts#resolveRunConfig`; `leases.ts#leasesToolEntries` | source-verified | Pass |
| Executed | Handler→engine→ledger chains verified per stage. | `lease-engine.ts`; `finance/obligations-night.ts` | source-verified | Partial |
| Effective | Fixed rent posts once; share/flex observability (F20-01) and attribution (F20-02) defective; schema drift F20-03. | `findings-and-fixes.md` | source-verified | Partial |
| Observable / recoverable | Lease/obligation observations; share payable missing (F20-01). | `observe.ts#buildObservation`; `obligations-night.ts#upcomingObligationItems` | source-verified | Partial |
| Settled / durable | Remaining rent visible as liability, not double-counted; leased land not valued as owned. | `scoring.ts#computeDetailedNav`; `state/nav.ts#assessNavAcrossStates` | source-verified | Pass |
| Repeatable / economical | Second lease cycle structurally available; **no fixed-seed 365-day run**, so tenant profitability not measured. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** see stages 1–6.
- **Registration / availability predicate:** lease state.
- **Handler:** verified per stage.
- **Engine mutation:** lease/farm/finance mutations traced.
- **Scheduler / Night caller:** `leaseRentNight` and `settleDueCropShare` in canonical Night passes.
- **Persisted state / invariants:** lease/field/obligation state after mutation/tick.
- **Observation / alert:** typed notices and enabling tools.
- **Ledger / NAV / settlement:** tenant NAV excludes owned-land value; liabilities included.

## Positive path (proposed, not executed)

Fixed-seed zero-owned-acre run: lease acreage, farm it, pay fixed installments and schedule flex settlement, renew; assert positive tenant margin through day 365.

## Negative / guard path (proposed, not executed)

Miss notice, double-settle and supply caller economics; assert no duplicate rent and (after fixes) specific payables/rejections.

## Findings touching this stage

- **F20-01 (Medium)**, **F20-02 (Medium)**, **F20-03 (Low)** — source-verified.

## Evidence caveat

Source-only at `b170effb`; no dispatcher run; terminal state/invariants/profitability **not runtime-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/water-rights.ts#fieldSetbackDistancesFromFeatures`, `src/farmbench/engine/water-rights.ts#withFieldSetbacks`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`. Historical stage analysis above is retained; no runtime probe was run.
