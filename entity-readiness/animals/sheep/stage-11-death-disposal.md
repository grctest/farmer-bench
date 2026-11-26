# Stage 11 — Death, disposal and disease failure

**Verdict:** Mostly functional. Mortality removes head and value, dead stock is non-saleable with a specific code, and copper-toxicity mortality is applied with withdrawal and vet cost. Residual: genetics duplicate-id invariant is a no-op, and copper mortality is integer-floored at the action. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `mortalityCheck` removes head; write-down applied | `src/farmbench/engine/livestock.ts:158`, `:260`, `:294-316` | source-verified |
| Dead stock rejection code | `src/farmbench/tools/livestock/registry-livestock.ts:100-107`, `:1380-1400` | source-verified |
| `assertStateInvariants` unique ids / non-negative head | `src/farmbench/engine/state/invariants.ts:89`, `:811`, `:910-915` | source-verified |
| Copper mortality floor up to 20% | `src/farmbench/engine/livestock-nutrition.ts:70`, `:543-545`; applied `:687-700` | source-verified |
| Disposal clock/compound charge | `src/farmbench/engine/livestock-husbandry.ts:1110-1266`; `lat.md/livestock-systems.md:29` | source-verified + committed-artifact |
| Disease quarantine/reportable standstill | `src/farmbench/engine/livestock-disease.ts:133`; `src/farmbench/engine/livestock-reportable.ts` (mapped `lat.md/livestock-systems.md:41`) | source-verified + committed-artifact |
| Genetics duplicate-id assertion never populates its set | `src/farmbench/engine/state/invariants-advanced-systems.ts:854-889` | source-verified |

## Full trace

- **Public tool / exact schema.** `husbandry_task task=dispose` (`care.ts:111-116`), `manage_livestock action=depopulate/report_disease/standstill_status/movement`, `manage_predation` disposal choice (`registry/predation.ts:26`), `run_herd_diagnostic`.
- **Registration / availability.** All gated on herd domain; provider-visible.
- **Handler.** Copper mortality committed in `applyCopperPoisoning` (`:678-781`) from the `minerals` followup (`:630-713`); general mortality via `updateLivestock` (`livestock.ts:158`, `:260`); deadstock sale rejection at `registry-livestock.ts:1380-1400` with `DEADSTOCK_NOT_SALEABLE`.
- **Engine mutation.** `head: remainingHead`, `healthPct`, `valueCents` write-down (`:687-700`); individual animals stamped `status:'dead'` (`:757-762`); disposal records and compound charges at night (`livestock-husbandry.ts:1266`).
- **Scheduler/Night caller.** Mortality is applied in `advanceHerdForTick`/`updateLivestock` during `runTick`; disposal compounding runs in the Night finance lifecycle pass (`lat.md/finance-night.md:9-11`).
- **Persisted state + invariants.** Head, value, individuals status, treatments, notices. Invariant hub: unique herd/inventory/notice ids (`invariants.ts:811-828`), safe-integer head/value (`invariants.ts:910-915`). Genetics duplicate check is a no-op (SH-09).
- **Observation / alert.** withdrawal/disposal notices with enabling tools (`observe-alerts.ts:1275-1315`); `get_herd_status` shows withdrawal and disease state.
- **Ledger / NAV settlement.** Vet cost and disposal fees post to ledger (`registry-livestock-followups.ts:638-657`; `care.ts:128-140`); head loss changes NAV via `livestockNavValueCents` (`scoring.ts:389-394`, `zone-observability.ts`).
- **Exact source symbols.** `mortalityCheck` `livestock.ts:158`; `applyCopperPoisoning` `livestock-nutrition.ts:678`; `DEADSTOCK_NOT_SALEABLE` `registry-livestock.ts:100`; `assertStateInvariants` `invariants.ts:89`; `assertGenetics` `invariants-advanced-systems.ts:854`.
- **Evidence class.** source-verified.

## §3 specific checks

- **Death removes animal from inventory and saleable output:** head decremented, value written down, dead individuals stamped. Pass.
- **Invariant prevents dead animal being sold/counted:** sale gate + deadstock code; hub bounds head/value. Pass for herd-level; genetics duplicate-id guard is ineffective (SH-09, Medium).
- **Rejection codes specific/non-destructive:** `DEADSTOCK_NOT_SALEABLE`, `WITHDRAWAL_BLOCKED`, `QUARANTINE_BLOCK`, `STANDSTILL_BLOCK` are known codes and return unchanged state on refusal. Pass.
- **No reroute through live-sale outlet bypassing gate:** all livestock product outlets call the same `livestockProductGateBlock` (`registry-livestock-sales.ts:446-452`). Pass.
- **Copper event applies once:** single `assessCopperPoisoning`/`applyCopperPoisoning`/vet posting per `minerals` action (`:624-657`). Pass. `deathsHead = floor(head × severity × 0.2)` (`:543-545`) so a small flock may realize zero deaths at sub-lethal dose — acceptable integer quantization, source-derived.
