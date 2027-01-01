# The wear-breakdown capacity farmer

Audit of FarmBench's wear → condition → capacity → repair/lay-up finance loop
through the public tool surface and the fixed-seed (`--seed 1`) dispatcher.
Lens: does fleet wear, breakdown grounding, lay-up and repair delay rebind
dispatch capacity and charge finance, rather than only changing purchase counts?

## Verdict

**Implemented and verified.** All nine findings are closed with engine/test
evidence. The automatic lay-up is temperature-aware and releases at the
crop-year rollover (probe-03, `wear-breakdown-capacity-readiness.test.ts`), the
day-1 fleet-collapse critical defect is gone, breakdowns now emit
`MACHINE_BREAKDOWN`, persist the resume list and charge the repairs ledger once
at completion (probe-02 + regression test), `get_action_capacity` publishes
per-cause counts and `projectAssetWatch` names `unlay_machine` for a laid-up
unit, repair spend is published by `get_machinery_status` and
`get_observation`, `repair_machine` labels its audit quote distinctly, the
odometer writer has a live caller, and the four machinery counterfactual lenses
now use distinct real seams instead of one collapsed patch. The committed
reference-artifact hashes for those lenses are stale and must be regenerated
outside this environment (documented in verification.md).

## Original audit verdict (pre-implementation, preserved)

**Not ready — one critical capacity-trap defect, one uncharged repair seam, and
collapsed year-scale lens evidence.** The core wear→condition→capacity chain is
live and observable (probe-02), repair quotes charge the ledger and withhold the
slot for modelled downtime (probe-04), and lay-up posts a real 8,500c debit and
notice (probe-03). But the automatic day-1 lay-up lays up the whole fleet for the
rest of the crop year and drops dispatch to **0 machine slots** (probe-03), a
breakdown is auto-repaired for free with no notice or ledger post (probe-02), and
the committed machinery lens counterfactuals are collapsed into one static
resale patch (probe-05).

- Technical support: 8/8 prompt anchors resolve; live callers confirmed for every
  load-bearing helper except `recordMachineDistanceKm` (test-only).
- Economic result: capacity does follow condition (grounding drops a slot) and
  repair does charge; the year-scale evidence does **not** isolate wear/lay-up.

## Report contents

- [verification.md](verification.md) — method, evidence classes, probe index, limits
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes
- [01-orientation.md](01-orientation.md) — what the agent can see
- [02-acquisition.md](02-acquisition.md) — buying kit buys a real slot
- [03-wear.md](03-wear.md) — wear from real `end_phase` work
- [04-breakdown-and-grounding.md](04-breakdown-and-grounding.md) — breakdown, grounding, slot removal
- [05-lay-up.md](05-lay-up.md) — winter lay-up notice, cost and capacity
- [06-repair-and-delay.md](06-repair-and-delay.md) — repair quote, downtime, withheld slot
- [07-finance.md](07-finance.md) — ledger postings for wear/repair/lay-up
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — year-scale evidence check

## Probes

| Probe | What it shows |
|---|---|
| `probes/probe-01-orientation-acquisition.seed1.ts` | status/capacity readouts; buy_machine 10→11 slots |
| `probes/probe-02-wear-breakdown.seed1.ts` | `end_phase` wear; natural breakdown; grounding; repair-complete slot return |
| `probes/probe-03-layup.seed1.ts` | day-1 night lay-up: 10 notices, 85,000c, capacity 10→0 |
| `probes/probe-04-repair-delay.seed1.ts` | repair_machine quote=ledger debit; downtime; REPAIR_ALREADY_PENDING |
| `probes/probe-05-reference-artifacts.seed1.ts` | seed-1 baseline + collapsed machine lens hashes |

## Method

- Evidence classes: `source-verified`, `runtime-probed`.
- Every finding cites a file/symbol live-caller chain and/or a `--seed 1` probe output.
- Full 365-day live simulation was not run (≈10–15 s per simulated day); see
  [verification.md](verification.md) for the year-scale substitute and its limits.
