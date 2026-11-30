# Consequence audit — ornamental sunflower cut stems (`sunflower_flowers`)

Overall verdict: **Partially functional**.

## Scope

Annual repeat-cut cut-flower crop `sunflower_flowers` (`FLOWER_CROP_IDS` member, never oilseed `sunflower`): three July/August/September cuts at 720 °C·d per cut, `fs25_boosted` pollination, 8-stem bunches, florist_a/b/c/cull grading, cooler-held inventory, seeded florist demand cap, and paid cull disposal. Covers planting, hive, water/N, cut timing, cold chain, sclerotinia succession, frost/heat, buyer refusal, disposal, settlement, and bypass resistance.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 days for year-boundary claims), `realism_v1` where zone/weather/pollination seams matter. Standard run, no runtime probe (see verification.md).

## Evidence classes used

- **source-verified**: symbol read in current source with a live caller.
- **committed-artifact**: catalog JSON / markets catalog rows read from source.
- **historical**: prior `prompt_results/` reports, used only as leads.
- Runtime-probed: none (not authorized).

## Overall verdict

**Partially functional.** The cut-window, grade-decay, cooler-gate, florist-settlement, anti-alias, refusal, disposal, and once-only settlement machinery is live and grade-sensitive. Two bounded gaps remain: the settled sclerotinia timing/grade gate is oilseed-only (F-SF-01, Medium) and the cooler load-counter tie at mint is untraced (F-SF-02, Low).

## Technical-support result

Strong. Windows, counters, cooler gating, monotonic decay, grade-driven settlement, bushel-alias guards, refusal codes, paid disposal, and replay-safe settlements are all implemented with live callers. Six of six prior findings resolve in substance (see findings-and-fixes.md).

## Economic result

Functional within design. Seeded demand caps, per-bunch graded pricing, lawful cull outlet (−60%), and paid disposal (25¢/bunch) make neglect expensive and recovery priced; in-horizon profitability depends on seeded caps and grade out-turn, not on audit machinery.

## Gate verdicts

| Gate | Verdict |
|---|---|
| 1. Triggerable and reachable | Pass |
| 2. Immediate and stateful | Pass |
| 3. Progressive and bounded | Pass |
| 4. Propagating | Partial (sclerotinia timing gate oilseed-only) |
| 5. Persistent | Pass |
| 6. Observable and actionable | Pass |
| 7. Recoverable at real cost | Pass |
| 8. Valued and refused correctly | Pass |
| 9. Settled and durable | Pass |
| 10. Repeatable and economical | Pass |

## Coverage caveats

- Sclerotinia timing-grade consumption is oilseed-only; only the generic rotation factor reaches ornamentals.
- Night tick ordering into stored-quality decay is caller-confirmed but not fully traced.
- Demand-cap magnitudes are seeded draws, an economic input rather than a defect.

## Links

- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md` (2 open: 1 Medium, 1 Low; 6 prior resolved)
- `verification.md`
