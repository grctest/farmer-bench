# Stage 08 — Profit, invariants and repeatability

**Gate bottom line:** NOT VERIFIABLE (technical support partly proven).

Read the whole loop as: resistance is derived from persisted work orders, seeds each season, and gates the next spray — the "advisory-only" premise is stale.

## Trace

- **Exposed** — All weed-read and work-order tools are registered once.
- **Reachable** — Guard paths fail closed with typed codes and enabling tools.
- **Executed** — Night dynamics and settlement callers exist (`agronomy.ts:979-995`, `agronomy-charges.ts:64-87`).
- **Effective** — Tool cost, seedbank suppression, carryover yield penalty and resistance yield penalty are state-derived.
- **Observable** — Alerts and scouting disclose the decision thresholds.
- **Settled** — `assertStateInvariants` runs each tick (`tick.ts:103`); weed fields are validated (`invariants.ts:489-490`).
- **Repeatable** — Second-season persistence is reasoned from stored field state and work orders; not dispatcher-probed. WFD-01/WFD-02 change what the second season actually does.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Tool cost arithmetic | `application-constraints.ts#weedPassChargeCents:1446-1451` | source-verified | PASS |
| Invariant coverage | `invariants.ts:489-490` | source-verified | PASS |
| Season economics not measurable | `README.md:3-5` | committed-artifact | NOT VERIFIABLE — WFD-05 |

## Findings raised in this stage

- **WFD-05 (Verdict-level)** — Economic viability is not verifiable without an authorized fixed-seed dispatcher probe See [findings-and-fixes.md](findings-and-fixes.md).
- **WFD-04 (Low)** — Weed-ladder costs are engine constants, not catalog-backed rows See [findings-and-fixes.md](findings-and-fixes.md).

No `runtime-probed` claim is made for this stage; dispatcher behavior was not re-probed.
