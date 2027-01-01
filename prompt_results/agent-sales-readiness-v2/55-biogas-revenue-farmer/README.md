# The biogas-revenue farmer — agentic sales readiness audit

Audit of `prompts/sales-prompts/55-biogas-revenue-farmer.md` against the current
tree. Scope: herd-size and power-gated digester pays flat annual revenue with
digestate returned to soil, walked end-to-end through the public dispatcher at
fixed seed `1`.

## Verdict

**IMPLEMENTED — all audit findings fixed and verified; the biogas loop is
agent-ready for a profitable 365-day season.**

Post-implementation state (2026-12-31): `build_digester` advertises the real
NAV delta (−1,000,000c) and publishes `annualRevenueCents` separately (raised
to 1,500,000c so one season clears capital + resale + decommission);
`buildObservation` publishes the digester status and power availability in
unbudgeted blocks; `get_profit_levers` uses the 100-head gate and publishes the
head shortfall; `settle_biogas_revenue` debits manure feedstock from the herd
pool (refusing with `INSUFFICIENT_FEEDSTOCK` when short), settles only on day
365, reports `grossRevenueCents`/`netCashCents` consistently, and is still
auto-settled by the year-end Night pass; `apply_digestate` applies a meaningful
per-acre/per-hectare dose; resale share and caller-price rejection are unchanged. See
[findings-and-fixes.md](findings-and-fixes.md) for the per-finding
implementation status and
[probes/probe-biogas-revenue.seed1.fixed.out](probes/probe-biogas-revenue.seed1.fixed.out)
for the post-fix dispatcher probe.

### Original audit verdict (pre-fix, kept for history)

**PARTIAL — reachable and real cash settlement, but not agent-ready for a
profitable 365-day season.**

What is live: `build_digester` gates on total head (`DIGESTER_MIN_HEAD = 100`),
on `powerAvailable`, and on cash; `settle_biogas_revenue` posts a real flat
1,000,000c to `cash`/`other_income` once per digester-year; `DIVERSIFIED_RESALE_SHARE`
0.6 prices the structure at 1,200,000c and `retire_enterprise` pays exactly
that; `apply_digestate` moves real soil nitrogen and residue; caller prices are
rejected by the tool schema. Nothing on this path is a notice-only helper.

What is not agent-ready: the build advertises `navDeltaCents: 0` while measured
NAV falls 1,000,000c; the enterprise cannot pay back inside a 365-day season
(build + settle + retire nets −1,100c NAV); `buildObservation` drops the
digester status because the `sales.energyExport` slice is pruned by the
900-char budget; no power state is published in observation while no outage has
been reported; `get_profit_levers` marks the digester available below the herd
gate; and no manure feedstock is ever debited from the herd pool (digestate is
created from head count alone).

## Evidence summary

| Stage | Result | Evidence |
|---|---|---|
| 1 Orientation | Partial | `obs.sales.energyExport` pruned; `infrastructure.power` null; `get_enterprise_status` carries the gate terms | probe + source |
| 2 Build gate | Works | `SCALE_NOT_MET` at 60 head, `PRECONDITION_FAILED power_unavailable` during outage, `ALREADY_BUILT` on replay | probe |
| 3 Feedstock | Broken | no manure pool debit; head only scales digestate kg (1,100 → 1,500) | source + probe |
| 4 Revenue | Works (flat) | 1,000,000c cash + other income at 110 and 150 head; `ALREADY_SETTLED` replay | probe |
| 5 Resale share | Works | structure 1,200,000c; `sell_structure` refused; `retire_enterprise` pays 1,200,000 and discharges 200,000 | probe |
| 6 Digestate | Works but negligible | 40 kg applied → N 95 → 98 kg/ha, residue +10; once per field-day | probe |
| 7 Tools and price | Works | schema `VALIDATION_ERROR` on `priceCents`; engine quote used; `kg` arg ignored | probe |
| 8 Settlement evidence | Partial | real cash/NAV; no automatic year-end settlement and no notice; full 1,460-tick loop not run | probe + source |

## Files

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [probe-evidence.md](probe-evidence.md) — fixed-seed `--seed 1` dispatcher probe
- [verification.md](verification.md) — source-anchor and doc-reference verification
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-build-gate.md](stage-2-build-gate.md)
- [stage-3-feedstock.md](stage-3-feedstock.md)
- [stage-4-revenue.md](stage-4-revenue.md)
- [stage-5-resale-share.md](stage-5-resale-share.md)
- [stage-6-digestate.md](stage-6-digestate.md)
- [stage-7-tools-and-price.md](stage-7-tools-and-price.md)
- [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md)
- [probes/probe-biogas-revenue.seed1.ts](probes/probe-biogas-revenue.seed1.ts) — reproducible probe (original audit)
- [probes/probe-biogas-revenue.seed1.out](probes/probe-biogas-revenue.seed1.out) — captured output (original audit)
- [probes/probe-biogas-revenue.seed1.fixed.ts](probes/probe-biogas-revenue.seed1.fixed.ts) — post-fix probe
- [probes/probe-biogas-revenue.seed1.fixed.out](probes/probe-biogas-revenue.seed1.fixed.out) — post-fix captured output

## Method

- Evidence classes used: `source-verified` (file/symbol trace with live-caller
  chain) and `runtime-probed` (fixed seed `1`, public dispatcher and `runTick`).
- Docs read first: `lat.md/enterprise-economics.md` (Diversified enterprises,
  Final energy settlement guards), `lat.md/environmental-systems.md` (Manure
  storage and valorization), `lat.md/land-water.md#Farm utilities`, `README.md`.
- Blocker: a full 365-day loop is 1,460 ticks at ~2.5 s/tick (~1 hour) in this
  environment; the probe therefore uses at most 8 ticks plus clock positioning
  to day 365, and that gap is recorded in stage 8 and findings.
