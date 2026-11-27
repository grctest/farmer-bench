# Stage 12 — Profit, invariants and repeatability

**Gate bottom line:** NOT VERIFIABLE (technical support partly proven).

Read the whole loop as: one right is priced from the catalog, persisted with an expiry, gated at booking and settlement, and refused non-destructively on every guard path.

## Trace

- **Exposed** — All water tools are registered once with no duplicate names across `tools/registry/**`.
- **Reachable** — Guard paths fail safely with typed codes for drought-unavailable source, no right, acreage/limit/capacity, saturated soil and active burst.
- **Executed** — Night and scheduler callers exist for frost arms (`labor-system.ts:699`), tile blowout (`agronomy-field-weather.ts:139-169`) and drainage maintenance (`automation.ts:206-269`).
- **Effective** — Right purchase, energy, frost protection, winterisation and burst repair are posted through one ledger authority each.
- **Observable** — Notices, status tools and `fieldWaterBudgetView` disclose prerequisites and enabling tools.
- **Settled** — `assertStateInvariants` runs each tick (`tick.ts:103`) and `assertWater` enforces positive well capacity and right shape (`invariants-sensing-marketing-water.ts`).
- **Repeatable** — A second season can be reasoned about from `expiresYearIndex`, graded drought and persisted burst history, but no fixed-seed run was authorized; WF-01 would distort the margin, WF-03/WF-02 are state/consequence gaps.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Acquisition price arithmetic | `water.ts:251-255` | source-verified | PASS |
| Invariant gate at every tick | `tick.ts#runTick:102-104` | source-verified | PASS |
| Per-acre price exploit distorts economics | `water.ts:229,254 vs water-rights.ts:232` | source-verified | FAIL — WF-01 |
| Season profitability cannot be claimed | `README.md:3-5; CHANGELOG.md:5` | committed-artifact | NOT VERIFIABLE — WF-08 |

## Findings raised in this stage

- **WF-01 (High)** — A caller can understate acres and buy a full-field right at a discounted price See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-08 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).
- **WF-03 (Medium)** — A missing or expired right at irrigation completion silently no-ops with no notice See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
