# Gate 10 — Repeatable and economical

## Outcome

**Not verifiable (runtime).** Source supports repeatable runs (deterministic seeded
draws, once-keys, bounded clamps), but no fixed-seed dispatcher probe was authorized, so
a second-season termination and the economy of the loader chain are **not** re-probed.

## Static repeatability evidence (source-verified)

- All hazard rolls are seeded through `uniform(seed, stream, day, coordinate, 0)`:
  breakdown (`rollBreakdown`), fire (`rollMachineFireIgnition`, annual 0.02 over 365
  nights), spill (`machinery.spill`), cold exposure, infrastructure inspection
  (`machinery` stream, night key), event damage (`events` system).
- Deterministic work-order ids via `allocateWorkOrderId`; machine ids via
  `nextMachineId`; notices via `uniqueNoticeId` with stable per-day keys.
- Bounded state: `MAX_INFRASTRUCTURE_ASSETS = 100`, `MAX_DRAINAGE_RUNOFF_STAMPS = 60`,
  `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP = 6`, wear per pass ≤ 5, hazard caps
  (breakdown 0.25/0.6, tip 1, fire pre-ignition per night), `MAX_SHOP_BAY_HOURS = 64`.
- `runTick` validates the system order and summary invariants every tick; full invariants
  per tick by default.

## Economy sketch (catalog, source-verified, not a probe)

- `skid_loader`: purchase 30,000c, used 15,750c, lease 6,750c/mo, 5 L/h, 70 L tank,
  rated 1.5 T, `suitableConstructTasks` grade/dig/lift/carry.
- Attachments: bucket 1,500c (0.8 T), blade 1,800c (1.2 T), forks 1,650c (1.0 T).
- Fuel: diesel quote base fallback 120c/L + pump premium 20c/L; yard delivery tiers;
  tanks refill at 5 L reserve floor.
- Service: nominal 100 h interval; service cost = repair quote floored at NAV uplift.
- Repair quotes and parts lead times from `repairQuoteCents` / `SHOP_PARTS`.
- Structure/asset construct lift: +10 condition points per crop year; storm damage up to
  40 pct per event; flood up to 15 pct (+10 runoff).

## Impossibility / guardrail observations

- The **economic result cannot be signed off** without the authorized probe: the docs
  themselves note that NAV and the as-of sale quote differ for the opening fleet, and the
  gating path that would price overload/tip loss is not live.
- A second season is expected to terminate without harness faults because the year
  boundary is a plain `yearIndex + 1` and all caps are bounded; this remains an
  expectation, not a verified result.
- Support cost (coding effort) is separate from economic viability; the feature is
  largely present and its omissions are wiring rather than architecture.

## Gate verdict

- Repeatable and economical: **not verified** (runtime not re-probed).
- Static repeatability/invariant support: present (source-verified).

