# Stage 8 — Repeatability — mixed flower + oilseed farmer

Verdict: **Not verifiable**. Evidence: **source-verified** for mechanics; economics/durability **not verifiable**. Audit control: seed 1 (recorded, not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Repeatable | flower cutting cycle | `engine/flower-contract.ts#flowerCutCycleForYear` | cut cycle scoped by year | source-verified |
| Repeatable | oilseed harvest cycle | `engine/crop-completion.ts#applyHarvestCompletion` | annual harvest path | source-verified |
| Durable | invariants | `engine/state/invariants.ts#assertStateInvariants`, `invariants-extra.ts#assertHistoryAndGradedLots` | guards present, no runtime replay | source-verified |

## Trace

- A flower cutting cycle and an oilseed harvest cycle can coexist in one year and cross a year boundary by source structure.
- Terminal settlement and invariant survival are source-verified only — no fixed-seed run.
- No profitability assumption is made.

## Gaps

- MX-06 (High) cull outlet; AUD-02 (Medium) heat rule; no runtime probe.

## Verdict rationale

Repeatability is supported by source structure, but terminal durability and profit are not verifiable without a probe.
