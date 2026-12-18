# 55 - The biogas-revenue farmer

Audit of the biogas sales lens on FarmBench: a herd-size and power-gated digester paying flat annual revenue with digestate returned to soil. Re-run of the `agent-sales-readiness-v2` scenario on 2026-12-18.

## Verdict

**Works as a flat-rent asset, not as the gated feedstock loop the lens describes.** The herd gate and the power gate are real at construction, the annual cash settlement is a real double-entry posting, the digestate lot is real and `apply_digestate` really mutates soil nitrogen, and the 60% resale share is realised in a real retirement sale. But neither herd nor power is checked again after construction (a zero-herd farm still collects the full annual payment), no manure ever moves into the digester, the settlement reports a gross figure that is not the cash it posts, and the persona counterfactual that claims to cover "biogas revenue" actually measures traceability credit - its committed hashes are identical to the ecosystem-credit lens.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partial - herd and power visible, digester revenue terms only via `get_enterprise_status`; bounded sales slice is pruned away |
| 2 Build gate | [stage-2-build-gate.md](stage-2-build-gate.md) | Works - herd, power, cash and once-key gates are live |
| 3 Feedstock | [stage-3-feedstock.md](stage-3-feedstock.md) | Missing - no manure movement; digestate is head-count derived |
| 4 Revenue | [stage-4-revenue.md](stage-4-revenue.md) | Works but ungated and mis-reported |
| 5 Resale share | [stage-5-resale-share.md](stage-5-resale-share.md) | Works at retirement; lien guard bypassed |
| 6 Digestate | [stage-6-digestate.md](stage-6-digestate.md) | Works - real soil-N write; bypasses the manure application rules |
| 7 Tools and price | [stage-7-tools-and-price.md](stage-7-tools-and-price.md) | Exposed and reachable; advertised non-price args are silently ignored |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | Real settlement probed; persona evidence is a proxy |

Findings: [findings-and-fixes.md](findings-and-fixes.md) (15 findings, 3 High / 6 Medium / 6 Low).
Probe appendix: [probe-evidence.md](probe-evidence.md).

## Findings at a glance

| Id | Severity | Finding |
|---|---|---|
| BR-01 | High | Herd and power gates are build-time only; settlement pays with zero herd and no power re-check |
| BR-02 | High | `retire_enterprise` bypasses the lien guard for pledged digester/energy structures |
| BR-03 | High | The bounded sales observation slice is pruned to `undefined` at opening scale, hiding buyer terms, standing and the energy-export slice |
| BR-04 | Medium | `build_digester` advertises `navDeltaCents: 0` while the immediate NAV delta is -1,000,000c |
| BR-05 | Medium | `settle_biogas_revenue` reports gross flat cash/coproduct while net cash is lower; three different figures for one event |
| BR-06 | Medium | `digesterNavDeltaCents()` is exactly 0, making the `energyExport` observation branch dead |
| BR-07 | Medium | Persona lens 55 is a traceability-credit proxy with hashes identical to lens 56; no counterfactual exercises biogas |
| BR-08 | Medium | `apply_digestate` bypasses manure setback/winter/incorporation gates and applies N only |
| BR-09 | Medium | Biogas tool schemas advertise arguments the handlers never read or echo |
| BR-10 | Low | Digester condition is displayed but never priced by settlement |
| BR-11 | Low | `get_enterprise_status` misnames the next blocker, omits power, and advertises an unenforced due day |
| BR-12 | Low | Retiring a digester strands digestate lots |
| BR-13 | Low | `sell_bulk_lot` does not consult `byproductSaleGate` |
| BR-14 | Low | The digester profit lever ignores the head gate and an existing digester |
| BR-15 | Low | One-season economics cannot profit: 2,000,000c capital vs 1,000,000c annual and 1,200,000c resale |

## Method and evidence

- **Docs**: read `README.md` and the non-test `lat.md` design docs named by the prompt, with full reads of the three focus docs `lat.md/enterprise-economics.md`, `lat.md/environmental-systems.md` and `lat.md/land-water.md`, plus the tool, state, finance, scoring, simulation, season, architecture, design-decision, livestock, nutrient, invariant and provenance docs. No `plans/`, `deferred/`, `lat.md/tests/**` or `.cache` docs were read.
- **Code**: traced every named symbol to its live callers in `src/farmbench`.
- **Runtime probes**: fixed seed `'1'` on the canonical opening farm, dispatched through the public tool surface (`createRun` -> `createSession` -> `invokeTool`). Probe scripts and captured output are in [probe-evidence.md](probe-evidence.md) and were not run as part of the test suite.
- **Not run**: the test suite and a full 365-day fixed-seed season, by operator instruction (compute). Settlement claims are therefore backed by the seed-1 dispatcher probe at the settlement points plus committed artifacts, not by a full-year replay.
