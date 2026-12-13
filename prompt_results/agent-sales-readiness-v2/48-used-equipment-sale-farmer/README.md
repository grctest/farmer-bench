# 48 - The used-equipment-sale farmer

Narrow sales lens: **resale value scaled by condition with gain/loss posting and work-order binding**. This audit traces whether a machine can be repaired, quoted from condition, listed and sold through the public tool, with proceeds and gain/loss posted to the ledger and reflected in NAV.

## Verdict

**PASS WITH FINDINGS** - `sell_machine` is a real, condition-scaled, gain/loss-posting sale with a live `MACHINE_IN_USE` guard. One Medium valuation split between NAV and the as-of sale quote and two Low argument/observation issues remain.

- Technical result: quote = condition x hours/age depreciation x used-sale haircut (`realisticResaleValueCents`), settlement nets 3% commission + flat transport, posts cash and gain/loss, removes the machine, and blocks machines bound to live work orders.
- Economic result: **not established** - no dispatcher probe or fixed-seed year was authorized. Runtime not re-probed.

## Documents

| Stage | Document |
|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Condition scaling | [stage-2-condition-scaling.md](stage-2-condition-scaling.md) |
| 3 Book value | [stage-3-book-value.md](stage-3-book-value.md) |
| 4 Work-order binding | [stage-4-work-order-binding.md](stage-4-work-order-binding.md) |
| 5 Sale call | [stage-5-sale-call.md](stage-5-sale-call.md) |
| 6 Gain/loss posting | [stage-6-gain-loss-posting.md](stage-6-gain-loss-posting.md) |
| 7 NAV reflection | [stage-7-nav-reflection.md](stage-7-nav-reflection.md) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification | [verification.md](verification.md) |

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

## Design docs used

`lat.md/machinery-labor.md` (machinery wear, acquisition and auctions), `lat.md/enterprise-economics.md`, `lat.md/scoring.md` (NAV buckets and the machinery NAV-vs-quote split), `README.md`.
