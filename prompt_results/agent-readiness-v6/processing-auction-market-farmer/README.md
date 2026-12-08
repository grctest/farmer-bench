# Processing-and-auction-market farmer audit

Persona: a cull-and-meat seller whose edge is the outlet - routing spent layers, culls and meat animals between processor slots and auctions while respecting capacity, commissions and sale gates over a 365-day season.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially
functional.)

### Enhancement pass

Counts: 2 confirmed / 0 corrected / 0 invalidated / 2 new. Enhanced severity totals: Medium 1,
Low 3, High 0, Critical 0 (the table below keeps the original Medium 0 / Low 2). Both original
Low findings re-verified; two new findings were added: a Medium processor-outlet parity gap
(cull-lot hold, residue test and welfare-violation record skipped by `send_to_processing`) and a
Low unbounded-`pickupDay` hidden-state defect. No runtime was re-probed. See
[findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).

- **Technical result:** the outlet loop is wired in source. Processor and auction paths settle through engine-owned fee/spread/price helpers, capacity is a persisted slot ledger checked before head removal, and every live outlet consults the single sale gate. `send_to_processing` reads `herdId` in current source, so the still-open PA-01 note is stale.
- **Economic result:** **not established.** No authorized runtime probe was run. Fixed setup: seed 42, `realism_v1`, "standard diversified farm", 365 days - **not re-probed**.

## Evidence setup

| Field | Value |
|---|---|
| Seed | 42 (fixed setup; not re-probed) |
| Ruleset | `realism_v1` |
| Opening scenario | standard diversified farm |
| Horizon | 365 days |
| Livestock detail | `individual` |
| Runtime | **not re-probed** |

## Stage index

| Stage | Document | Result |
|---|---|---|
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source) |
| 2 | [stage-2-processor-path.md](stage-2-processor-path.md) | Functional (source) |
| 3 | [stage-3-auction-path.md](stage-3-auction-path.md) | Functional (source) |
| 4 | [stage-4-sale-gates.md](stage-4-sale-gates.md) | Functional (source) |
| 5 | [stage-5-weight-advice.md](stage-5-weight-advice.md) | Advisory only |
| 6 | [stage-6-settlement.md](stage-6-settlement.md) | Functional (source) |
| 7 | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Not established |

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

Critical 0 / High 0 / Medium 0 / Low 2.

## Scope

Agentic farming operations only. Breeding, feeding, health programmes and finished-goods processing are out of scope except where an outlet decision changes them.
