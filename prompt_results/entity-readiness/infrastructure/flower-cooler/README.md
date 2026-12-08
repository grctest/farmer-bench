# Flower cooler (`flower_cooler`) entity audit

Fixed evidence setup for every claim in this folder: seed **42**, current ruleset,
opening scenario **"standard diversified farm"**, horizon **365 days**. No
dispatcher/harness probe was run (not authorized); runtime behaviour is marked
**not re-probed**. `rg` is not installed in this environment, so searches used the
Grep tool / `grep -rn` with equivalent patterns (recorded in `verification.md`).

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional
-> Partially functional)

> **Enhancement pass:** all 10 findings re-derived from current source; confirmed 10,
> corrected 0, invalidated 0, new 0. Runtime not re-probed. See
> `findings-and-fixes.md#enhancement-pass-summary`.

- **Technical support:** the cooler is a real, buildable, uniquely identified
  structure with bunch capacity, a live Night decay caller, operating cost,
  repair/failure plumbing, observation and a persisted-grade florist sale. It is
  *not* a complete loop: harvest bypasses the capacity gate, sale only requires
  *some* cooler to exist rather than the lot being cooled, the failed asset does
  not accelerate decay, there is no setpoint action, and NAV double counts the
  asset.
- **Economic result:** **not verifiable** (no fixed-seed run). One source-verified
  economic defect exists: the cooler contributes 900,000c to NAV for a 400,000c
  capital outlay (structure basis 500,000c plus infrastructure-asset basis
  400,000c).

## Index

| File | Stage |
| --- | --- |
| `stage-01-identity-discovery.md` | Identity, catalog and discovery |
| `stage-02-construction.md` | Construction: cash, lead and placement |
| `stage-03-capacity-entry.md` | Capacity in bunches and the entry gate |
| `stage-04-holding-setpoints.md` | Holding temperature and relative humidity |
| `stage-05-nightly-decay.md` | Nightly decay and grade/spoilage |
| `stage-06-decay-to-price.md` | Decay-to-price |
| `stage-07-failure-repair-weather.md` | Inspection, failure, repair and weather |
| `stage-08-enabling-tool.md` | The cooler as an enabling tool |
| `stage-09-operating-cost.md` | Operating cost and labour |
| `stage-10-observation-recovery.md` | Observation and recovery |
| `stage-11-resale-nav.md` | Resale and NAV |
| `stage-12-failure-modes.md` | Failure modes and recovery |
| `stage-13-profit-repeatability.md` | Profit, invariants and repeatability |
| `findings-and-fixes.md` | Ranked findings with fixes and regression scenarios |
| `verification.md` | What was verified, commands, evidence classes |

## Finding counts

Critical 0, High 3, Medium 5, Low 2 (see `findings-and-fixes.md`).
