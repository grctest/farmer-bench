# Pasture and grazing-lease farmer - agent-readiness audit

Persona: a grass renter whose edge is leased forage - pasture by acre or AUM, rotation inside rest/residual rules, and grass converted into herd condition without owning ground.

- Ruleset: `realism_v1`; horizon 365 days / 1,460 ticks; opening scenario canonical `standard` (10,000,000 cents cash, 40-acre lease, opening layer herd `H-001`; the persona buys or converts ruminant stock and leases pasture).
- Seed: none fixed - no runtime probe was run. Claims are **source-verified** unless marked; runtime **not re-probed**.

## Verdict

- Overall: **Partially functional**.
- Technical support: the paddock loop (establish, rotate, graze, rest, fence, water, parasite load) and the pasture-assignment loop are wired end to end. Two mechanics undercut the rotation edge: the vacated-paddock rest clock is credited 7 days per move (PG-5) and `lease_pasture` discards a caller's partial acres (PG-4).
- Economic viability: **not established** - no fixed-seed 365-day run. Source arithmetic: a grazing lease costs a full annual rent while paddock/field forage is free standing grass, so profitability hinges on herd gain versus rent, which this audit cannot measure without a run.

## Document index

| Document | Stage |
| --- | --- |
| `01-orientation.md` | 1 Orientation |
| `02-leasing.md` | 2 Leasing |
| `03-rotation-and-enabling.md` | 3 Rotation and enabling |
| `04-growth-and-recovery.md` | 4 Growth and recovery |
| `05-stocking.md` | 5 Stocking |
| `06-reserves-and-condition.md` | 6 Reserves and condition |
| `07-profit-and-repeatability.md` | 7 Profit and repeatability |
| `findings-and-fixes.md` | all |
| `verification.md` | all |

## Re-audit guard

- F1 (Medium, prior: `pastureIntake` debits only the first eligible leased field while stocking density aggregates all `pastureAcres`) - **confirmed with nuance** at `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake` + `livestock-tick.ts:1280-1327`: intake walks fields in order and stops when the (demand-limited) quarterly need is met, while density divides by all grazeable acres. Re-reported as PG-1.
- F2 (prior: `lease_pasture` lists honoured rate inputs in `ignoredArgs`) - **not reproduced**: current `lease_pasture` returns an always-empty `ignoredArgs` even though it clamps rates and overrides caller acres with the bound field. Re-reported as PG-2 (the opposite drift).
- F3 (prior: 65th paddock throws `TypeError`) - **not reproduced**: `src/farmbench/engine/housing.ts#establishPaddockResult` returns `RECORD_CAP_EXCEEDED` at 64 instead of throwing.
