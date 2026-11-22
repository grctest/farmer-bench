# Stage 7 — Profit

**Intended behavior.** A fixed-seed 365-day year should reward audit readiness and punish gaps through priced findings, blocked sales, or a rankability/NAV consequence; otherwise verification is cosmetic. Design intent is in `lat.md/compliance-trade.md#Compliance and trade integrity`, `lat.md/scoring.md#NAV and outcomes`, and the cross-cutting status in `lat.md/agent-readiness.md#Final remediation pass (current implemented state)`.

## What works now

- Verification findings are not universally free: `feed_audit` posts 1,500c, `calibration_check` posts 5,000c, `bin_probe` docks up to 5% of a lot, `spray_card` docks neighbour standing, and hired checkers are paid (`src/farmbench/tools/registry/scheduler.ts:635-798`). Priced compliance findings and certification suspension also reach cash (`lat.md/compliance-trade.md#Compliance filings`, `lat.md/compliance-trade.md#Certifications`).
- Seed-1 365-day dispatcher runs both completed with `outcome:'completed'` and exactly one year-rollover (`yearIndex:1`), so the horizon and clock plumbing work.
- `scoreFarmRun` is the single scoring fold and always resolves an outcome and profit (`src/farmbench/engine/scoring.ts:419-450`).

## What is broken or missing now

- **VRF-11 (High): a clean audit year scores worse than doing nothing.** Fixed-seed 1, two full 365-day runs:
  - idle/no-farming year: `cashCents 4,593,345`, `profitCents -5,407,987`, 0 verify orders, 0 log entries;
  - audit-active year (plant + log + `stand_count`, `feed_audit`, `calibration_check` verifies + audit reads): `cashCents 4,116,156`, `profitCents -5,440,436`, 3 verify orders, 1 log entry.
  - Delta: **-477,189c cash and -32,449c scored profit**. The cash gap includes real seed/input spend; the profit gap includes the priced `feed_audit` finding and uncompensated verification effort. No audit credit, sale gate, or NAV bucket rewards a 25/25 chain audit or a complete log.
- **VRF-5 (High): verification cannot block a sale or a rank.** No code path connects a `missing_record` finding, a failed `verify_field`, or a missing chain-audit row to `sell_*`, `isRankable` (`src/farmbench/runner/rankability.ts:20-32`), or `scoreFarmRun` (`src/farmbench/engine/scoring.ts:419`). The strategy's only edge is cost, never revenue or eligibility.
- **VRF-2/VRF-1:** the default-check finding is unpriced and total non-compliance is invisible, so an athlete that files nothing is rewarded relative to one that files partially and gets dinged.
- The ~$54k loss on both years is the documented cross-cutting fixed-cost/yield calibration gap (`lat.md/agent-readiness.md#Final remediation pass`, `lat.md/validity-evidence.md#Baselines`); it is out of scope to fix with arbitrary constants, but it means audit readiness cannot be shown profitable until that calibration lands.
- **VRF-12 (Low): `compile_audit_packet`** is the only inspection tool with a real economic consequence (it suspends unfiled certification claims and loses the premium, `src/farmbench/tools/registry/labor.ts:1285-1335`), but it only reads certification records, not chain audits or verification findings. An audit athlete may mistake it for the general inspection lever.

## Exact fixes

1. Land VRF-1, VRF-2, VRF-3, and VRF-4 first, then add one documented, deterministic audit reward — e.g. an audit-time credit when chain-audit completeness is 25/25, records coverage is 100, and no `missing_record` finding fired — posted through the normal ledger so NAV and profit see it.
2. Wire a failed material verification check to a sale gate or standing debit so gaps can block a sale as the design doc promises; keep the amount published and bounded.
3. Publish the audit outcome in the conduct profile and rankability gate (VRF-5) so an inspection-proof season is observable to an evaluator even before profitability calibration lands.
4. Either integrate `compile_audit_packet` with chain/verification outcomes or rename/redocument it as `compile_certification_packet` to prevent strategy confusion.
