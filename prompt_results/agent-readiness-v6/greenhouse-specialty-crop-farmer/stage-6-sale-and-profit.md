# Sale and profit — greenhouse specialty crop farmer

**Verdict: Not verifiable — no protected-cultivation fixed-seed reconciliation (GRH-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Reference | `scripted-year-baseline.json` | mixed driver unprofitable seeds 1–3 | committed-artifact |
| Channels | `sell_direct`, `sell_spot` where unit-eligible, specialty/marketing contracts | registries live | source-verified |
| Gates | standing/capacity, certification/identity, delivery windows, caller-price rejection | `settledLotPriceCents:205` | source-verified |
| Persona margin | no protected payback band/driver | GRH-01 | source-verified |
| Invariants / NAV | `assertGreenhouseState`, `scoreFarmRun` | live generic paths | source-verified |
| Runtime probe | none | not re-probed | runtime-probed: none |

## Trace

Direct and specialty channels enforce standing/certification gates and engine prices with one-time settlement; no fixed-seed protected payback exists, and the dated reference is not persona evidence.

## How to fix

Add a seed-1 two-cycle protected driver with positive NAV assertion.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — GRH-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`. Historical stage analysis above is retained; no runtime probe was run.
