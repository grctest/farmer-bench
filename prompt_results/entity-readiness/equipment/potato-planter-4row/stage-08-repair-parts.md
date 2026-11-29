# Stage 8 — Repair and parts (Potato planter (4-row))

Verdict: **Partially functional (source-only)**. Runtime behaviour is **not re-probed**; this document records the code path that would execute, not an observed dispatcher run.

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

## Complete trace

- **Public tool / exact schema:** `repair_machine` (full/express/yard) — schema {machineId, vendor, express, partsInStock, ...}
- **Registration & availability predicate:** `registry/machinery-repair.ts#repairToolEntries`
- **Handler:** repair handler; `engine/machinery.ts#repairQuoteCents` (`:855`), `#repairDowntimeDays` (`:824`)
- **Engine mutation:** condition/hours recover to quoted post-repair state; rejected quote consumes nothing
- **Scheduler / Night caller:** repair downtime blocks binding until returned
- **Persisted state & invariants:** `machine.condition`, `engineHours`, `partsStatus`, `repairTimeDays`
- **Observation / alert:** quote plus enabling tools disclosed
- **Ledger / NAV settlement:** parts/fee posted once; express 1.5×; yard half-cash with skill ≥0.5 and 4 crew-hours
- **Exact source symbols:** `machinery.ts#repairQuoteCents`, `#repairDowntimeDays`, `#repairPartsDelayDays`, `registry/machinery-repair.ts#repairToolEntries`
- **Entity-specific reality at this stage:** No entity-specific deviation re-verified at this stage; the shared machinery loop applies.

## Evidence matrix

| Gate | Current-source determination | Evidence class |
|---|---|---|
| Exposed | exactly one registry entry, provider-visible, correct phase/domain | source-verified |
| Reachable | prerequisites, cash/capacity and enabling tools are state-derived | source-verified |
| Executed | code path traced through handler → engine → scheduler | source-verified (runtime not re-probed) |
| Effective | intended crop/economic/risk variable is mutated from persisted truth | source-verified |
| Observable & recoverable | status/observation discloses state and next enabling tool; refusals non-destructive | source-verified |
| Settled & durable | ledger/NAV post once; invariants hold post-invoke and across ticks | source-verified |
| Repeatable & economical | second-cycle persistence is structural; no single seed proves profitability | source-derived / not re-probed |

## Findings open at this stage

### COMMON-05 — Low: Repair downtime is not simply '2 or 4 days'

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`repairDowntimeDays` (`engine/machinery.ts:824-852`) = (2 if conditionGain ≤ 20 else 4) + `repairPartsDelayDays` (0 stocked / 2 baseline / 5 peak, `:810-816`) − 1 express − 1 yard, floored at 1. The prompt's flat '2 or 4 days' omits parts delay and discounts. Re-verified source-verified.

**Fix:** Update the prompt citation and add a table-driven regression over conditionGain, partsInStock, peakSeason, express and vendor.

- **Positive regression:** Gain 10, stocked, baseline, dealer, non-express -> 2 days; gain 30, ordered, peak -> 9 days.
- **Negative regression:** Gain 0 -> RangeError; vendor other than yard/dealer -> RangeError.


## Non-claims

No dispatcher execution, fixed-seed profitability, or cross-season run is claimed for this stage.
