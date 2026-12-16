# Food-safety and traceability farmer - readiness audit (v6)

Prompt: `prompts/scenario-prompts/37-food-safety-traceability-farmer.md`

Run configuration: `seed` 1 (illustrative; no run executed), `rulesetId` `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks.

## Verdict: Partially functional

- **Technical support:** treatment records, withdrawal clocks, residue draws, traceability gates, egg-contamination refusal, livestock sale gate and audit credit are wired. The raw-lot withdrawal fallback is species-wide when lineage is omitted - conservative, but an unmapped product id has no fallback (`H-37-1` recharacterised).
- **Economic viability:** **not established**. No 365-day saleability season was executed.

Evidence classes: **SV** source-verified, **CA** committed-artifact, **RP** runtime-probed (none), **H** historical. Runtime not re-probed.

## Stage documents

| # | Stage | Source status | Document |
|---|---|---|---|
| 1 | Orientation | Pass | [01-orientation.md](01-orientation.md) |
| 2 | Treatment discipline | Pass | [02-treatment-discipline.md](02-treatment-discipline.md) |
| 3 | Residue testing | Pass (source) | [03-residue-testing.md](03-residue-testing.md) |
| 4 | Traceability | Pass | [04-traceability.md](04-traceability.md) |
| 5 | Sale gates | Partial (`H-37-1`) | [05-sale-gates.md](05-sale-gates.md) |
| 6 | Evidence | Pass | [06-evidence.md](06-evidence.md) |
| 7 | Profit | Not established | [07-profit.md](07-profit.md) |

Supporting: [findings-and-fixes.md](findings-and-fixes.md) - [verification.md](verification.md)
