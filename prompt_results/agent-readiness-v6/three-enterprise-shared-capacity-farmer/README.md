# Three-enterprise shared-capacity farmer - agent-readiness v6 audit

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Chosen three-way contention: **dairy (milking parlor crew hours), flowers (shared flower cooler), apiary (shared automation/power load)**, contending over one labour pool, one cooler and one power budget. No dispatcher probe was authorized, so runtime behavior is **not re-probed**; claims are **source-verified** against current `src/farmbench`.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** Capacity really is one farm-wide pool (crew, machines, trucks, power) and the scheduler arbitrates one pool across every enterprise. Shared-asset use is debited once at farm level. Per-enterprise cost attribution is absent, so an agent cannot see which of the three enterprises pays for what.
- **Economic viability: Not established.** No fixed-seed 365-day run was executed.

Finding counts: Critical 0, High 0, Medium 1, Low 1.

## Index

| Document | Scope |
| --- | --- |
| [01-activation.md](./01-activation.md) | Stage 1: three domains activate and tick |
| [02-shared-capacity.md](./02-shared-capacity.md) | Stage 2: one finite pool of hands/fleet/power |
| [03-arbitration.md](./03-arbitration.md) | Stage 3: deterministic ranking and resume |
| [04-shared-asset.md](./04-shared-asset.md) | Stage 4: cooler/generator debited once per use |
| [05-settlement.md](./05-settlement.md) | Stage 5: per-enterprise output and NAV buckets |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings, fixes, regression scenarios |
| [verification.md](./verification.md) | Verified/not verified, queries, environment |

## Prior-audit state

The prompt's guard says scheduler arbitration/pause/resume and capacity derivation are resolved, and F105-01 (no `enterpriseId` split of shared-asset costs) remains Medium. Current source confirms the scheduler pool is state-derived and shared; F105-01 is re-derived below as TESC-01.
