# Forage and hay enterprise farmer — agent readiness v6
**Overall verdict: Partially functional. Forage status, lab turnaround and Night cure are live; certification coverage trusts caller crop identity. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


Current-source re-run (rerun3 / batch-047), re-derived from direct reads of current `src/` and `lat.md/`. One overall verdict: **Partially functional**.

Forage establishment, mow/rake/bale work orders, Night curing/spoilage, delayed lab results and hay sale are wired to live callers. One High defect remains: `sell_forage` derives certification crop identity from a caller argument rather than persisted lot provenance. No runtime success is claimed.

## Technical support

**Functionally wired in current source.** `manage_forage` resolves once with `schedule|test|budget|status` actions; `applyForageWorkOrderCompletion`, `advanceForageNight` (live caller in `labor-system.ts`), `setForageBudget`, `testForageLot` and `sellSpotLot` all reach real handlers. No double Night advancement (source-verified).

## Economic result

**Not verifiable, with one premium-identity defect.** `sell_forage` can apply a caller-selected certification premium (F23-01). No fixed-seed run was executed; the committed reference marks seeds 1–3 unprofitable (committed-artifact).

## Scope

Hay/forage production and home herd feeding only; no dairy/beef sale enterprise or grain marketing. Household and succession tools out of scope.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Claims use **source-verified**, **committed-artifact** and **historical**; no claim is **runtime-probed** (no dispatcher probe, test chain, or live model provider was authorized).

## Severity counts

Open findings — Critical 0, High 1, Medium 0, Low 0. Findings now fixed in current source: **none**.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | [stage-2-establishment.md](stage-2-establishment.md) | Fully functional |
| 3 | [stage-3-cutting-and-curing.md](stage-3-cutting-and-curing.md) | Fully functional |
| 4 | [stage-4-baling-and-storage.md](stage-4-baling-and-storage.md) | Fully functional |
| 5 | [stage-5-budget-labs-and-use.md](stage-5-budget-labs-and-use.md) | Fully functional |
| 6 | [stage-6-sale.md](stage-6-sale.md) | Partially functional |
| 7 | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Partially functional |

## Top open issues

- **F23-01 (High):** sell_forage uses caller-declared cropId for certification premium instead of persisted lot provenance

## Now-fixed items

- None.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 1 open finding — F23-01 High. No prior forage finding closed this wave.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
