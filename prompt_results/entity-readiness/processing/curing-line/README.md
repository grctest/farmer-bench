# Curing processing-line entity audit — report index

- Prompt: `prompts/plan-prompt/processing-05-curing-line.md`
- Entity: the `curing` (Curing and smoking) capital processing line — a low-throughput, meat-input specialty line.
- Evidence frame adopted (recorded, **not executed**): fixed seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (4 phases/day). No fixed-seed dispatcher probe was authorized, so **runtime behavior was not re-probed**.
- Method: source-first static audit. Current claims are **source-verified**; design-doc intent is **committed-artifact** (dated evidence); prior-audit text is **historical**. There are **no runtime-probed** claims in this report. No `bun test`, check chain, live model provider, source/catalog/config/doc edits, or subagents were used.
- Prior report in this folder was treated as a historical lead only and has been overwritten.

## Overall verdict

**Partially functional.**

- **Technical support:** the end-to-end loop is present and gated — `build_processing_line` posts 6,800,000¢ and a NAV-bearing structure; `process_value_added_batch` consumes a real raw lot, applies the 0.72 yield and mints a `VAL-LOT-…` / `VAL-BATCH-…` kilogram lot with no caller-set quantity or price; Night spoilage applies the 0.6 haircut once with a balanced write-down; `finishedGoodPriceCentsPerKg` (3,000¢/kg) and `finishedGoodSaleGate` are the single price/lineage authority at every sale outlet; observation and alerts disclose capacity, age, shelf life and recovery tools. Three caveats remain: the finished lot carries the line's static grade rather than the source lot's persisted quality (F-01), batch processing has no domain idempotency key (F-03), and `sell_product` cannot target a specific finished lot (F-04). A fourth, newly found defect blocks the capital exit: `sell_structure` discloses `decommission_processing_line` as its recovery tool, but that tool is not registered (F-02).
- **Economic result: not established.** Static source-derived arithmetic at full capacity is 90 kg raw/day × 0.72 = 64.8 kg finished/day; labour 90 × 22 × 25 = 49,500¢/day; energy 90 × 540 = 48,600¢/day; 98,100¢/day transformation cost against a 3,000¢/kg register (194,400¢/day gross before channel terms). Raw-lot book value is carried into the finished lot and spoilage removes 60% after 90 days, so this is an upper bound, not proof of profitability; no fixed-seed 365-day run was performed.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 (F-01, F-02) |
| Medium | 2 (F-03, F-04) |
| Low | 1 (F-05) |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Identity and line profile | Fully functional | [stage-01-identity-and-line-profile.md](stage-01-identity-and-line-profile.md) |
| 2 | Build and capital | Fully functional | [stage-02-build-and-capital.md](stage-02-build-and-capital.md) |
| 3 | Batch processing and lot minting | Partial | [stage-03-batch-processing-and-lot-minting.md](stage-03-batch-processing-and-lot-minting.md) |
| 4 | Shelf life and spoilage | Fully functional | [stage-04-shelf-life-and-spoilage.md](stage-04-shelf-life-and-spoilage.md) |
| 5 | Sale gate and price authority | Partial | [stage-05-sale-gate-and-price-authority.md](stage-05-sale-gate-and-price-authority.md) |
| 6 | Postharvest interaction | Partial | [stage-06-postharvest-interaction.md](stage-06-postharvest-interaction.md) |
| 7 | Observation and alerts | Fully functional | [stage-07-observation-and-alerts.md](stage-07-observation-and-alerts.md) |
| 8 | Failure modes and recovery | Partial | [stage-08-failure-modes-and-recovery.md](stage-08-failure-modes-and-recovery.md) |
| 9 | Profit, invariants and repeatability | Not verifiable | [stage-09-profit-invariants-and-repeatability.md](stage-09-profit-invariants-and-repeatability.md) |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact source fixes, positive/negative regression scenarios, and the "Resolved since prior audit" subsection.
- [verification.md](verification.md) — method, source inventory, evidence labels and limits.
