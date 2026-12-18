# Food-safety residue lab testing service entity audit (`food_safety_residue_lab`)

Fixed evidence record: seed `fsl-audit-2026-12-18` · ruleset `realism_v1` (difficulty `standard`, `livestock.detail = individual`) · opening scenario `default home-place farm` · horizon 365 days / 1,460 ticks / four phases per day.

**This is a source-only audit. Runtime behavior was not re-probed** (no fixed-seed dispatcher probe, no `bun test`, no live model provider, no full check chain). Claims are labelled **source-verified**, **committed-artifact** (prior report in this folder, historical lead only), **runtime-probed** (none), or **historical**. Source-derived arithmetic is used only for structural impossibility/integer checks, never to claim runtime success.

## Verdict

- Overall: **Partially functional**.
- **Technical support: Partially functional.** The lab tool is registered once, provider-visible, schema-closed, idempotent by lot, and the persisted result gates every sale outlet; withdrawal clocks, lineage and apiary holds are live state with live callers. Four High gaps break advertised or consequential behavior (fine waived on low cash, the tool's antibiotic screen cannot go positive, no lawful disposal for a residue-failed lot, and the apiary residue clearance path accepts a `verified` argument it ignores and an unrelated passing lot screen).
- **Economic: Not verifiable source-only.** Fee (`1,500c`) and fine (`30,000c`) are rule-owned integers and are posted through the ledger; the value of a lot that clears the gate, and profitability of a treated-animal season path, cannot be established from the fee constants or a single seed without a runtime probe.

## Documents

| Stage | Document | Result |
|---|---|---|
| 1 Exposed | [01-exposed.md](01-exposed.md) | Pass |
| 2 Reachable | [02-reachable.md](02-reachable.md) | Pass |
| 3 Executed | [03-executed.md](03-executed.md) | Pass with caveats |
| 4 Effective | [04-effective.md](04-effective.md) | Fail (advertised antibiotic screen cannot be positive) |
| 5 Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Fail (no recovery/disposal for a failed lot; misleading `verified`) |
| 6 Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Fail (fine skipped when cash is short) |
| 7 Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Not verifiable source-only |

Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md). Method and source anchors: [verification.md](verification.md).

Finding counts: Critical 0 · High 4 · Medium 2 · Low 1.
