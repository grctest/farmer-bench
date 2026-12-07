# Stage 7 — Profit

Does a fixed-seed 365-day year reward careful, hazard-aware siting and punish
lethal sites?

## Verdict: Partially functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Partial | Per-day hazard values; no seasonal projection |
| Reachable | Yes | Daily system runs over the year |
| Executed | Yes | Per tick |
| Effective | Yes | Honey and survival move |
| Observable | Partial | Agent sees current factors, not a season/ROI forecast |
| Settled | Yes | End-of-season honey value |
| Repeatable | Yes | Seeded |

## Per-stage trace

- Per-tick consequences are real (`bees.ts:1213-1272`), so over 365 days a
  lethal site does depress output.
- But `assessHiveSiting` only returns per-day costs
  (`apiary-quality.ts:667-684`); no tool projects annual honey, colony loss or
  net-of-relocation profit for a candidate site.
- Relocation cost is priced (`repositionCost`, `apiary-quality.ts:635-652`) but
  never compared against a projected hazard loss.

## What works

The year-level outcome is causally shaped by siting because the daily penalties
accumulate.

## What is broken/missing

There is no 365-day siting profit lens: the agent must guess whether
relocating a colony pays for itself. See finding H2.
