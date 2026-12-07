# Findings and fixes — ornamental sunflower

Run identity: seed 1, standard, 365-day horizon. Runtime not re-probed.

## Resolved since prior audit
No prior ornamental-sunflower consequence report existed under `prompt_results/`, so there are no old findings to resolve or carry.

## Open findings

### OS-01 — Frost hardiness is provisional for `sunflower_flowers` (Medium, calibration gap)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/water-rights.ts:1176` (`sunflower_flowers: 2`), `FROST_HARDINESS_PROVISIONAL_CROP_IDS` (`:1193`).
- **Why it matters:** frost loss to a bloom is priced from an uncalibrated threshold.
- **Exact fix:** source a hardiness value for ornamental sunflower and replace the provisional entry.
- **Positive regression:** -1 °C on bloom → loss > 0 with provisional disclosure.
- **Negative regression:** +5 °C → zero loss.

### OS-02 — Surplus unsellable after seeded demand cap (Low, economic)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/flower-enterprise.ts:219`, `:297`.
- **Why it matters:** the demand cap is a random draw; excess stems must be culled/disposed at cost.
- **Exact fix:** disclose projected headroom in the cut-window alert; keep the cap authoritative.
- **Positive regression:** over-cap settlement → `CAPACITY_EXCEEDED`, remainder disposed once.
- **Negative regression:** within cap → full settlement.

### OS-03 — Pollination gain is real but hive-dependent (Low)
- **Evidence class:** source-verified.
- **Location:** `src/farmbench/engine/bees.ts:646`.
- **Why it matters:** `fs25_boosted` is a strong sensitivity; an unpaid/failed hive must not yield a premium lot. The bee path applies the factor, but the hive cost-boundedness was not fully traced.
- **Exact fix:** assert hive rental cost is posted for any pollination boost > baseline.
- **Positive regression:** no hive → pollination factor ≤ baseline.
- **Negative regression:** paid hive → boost applied and cost posted once.

## Non-findings
- No oilseed alias in host group, bee key or yield mapping; cut counter, cooler gate, persisted-grade settlement, cull refusal and demand cap are implemented.
