# Land-and-capital expansion farmer - agent-readiness v6 audit

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was authorized, so runtime behavior is **not re-probed**; claims are **source-verified** against current `src/farmbench` unless marked historical.

## Overall verdict: Partially functional

- **Technical support: Partially functional.** Credit, land purchase/auction, fixed/flex/crop-share/grazing leases, water rights, drainage, infrastructure, machinery and automation have live handlers, engine pricing and Night settlement. The rent-renegotiation surface is duplicated and self-approved with a caller-influenced accepted rent.
- **Economic viability: Not established.** No fixed-seed 365-day expansion was run; payback of land, water and machinery within one season was not measured.

Finding counts: Critical 0, High 0, Medium 1, Low 1.

## Index

| Document | Scope |
| --- | --- |
| [01-orientation.md](./01-orientation.md) | Stage 1: discovery/status readouts |
| [02-capital.md](./02-capital.md) | Stage 2: credit, operating line, collateral, lien |
| [03-land-acquisition.md](./03-land-acquisition.md) | Stage 3: auction, buy/sell land |
| [04-leasing.md](./04-leasing.md) | Stage 4: lease structures, notices, rent |
| [05-water-infrastructure.md](./05-water-infrastructure.md) | Stage 5: water rights, tile, infrastructure, power |
| [06-machinery.md](./06-machinery.md) | Stage 6: machines, contractor, automation |
| [07-settlement-profit.md](./07-settlement-profit.md) | Stage 7: obligations, bankruptcy, NAV, repeat |
| [findings-and-fixes.md](./findings-and-fixes.md) | Ranked findings, fixes, regression scenarios |
| [verification.md](./verification.md) | Verified/not verified, queries, environment |

## Prior-audit state

The prompt's guard says lease structure/rent/notice/termination and the fixed finance Night order are live, the land-enterprise NAV double count is removed and automation/credit-default consequences are wired; current source agrees. F11-01 is confirmed below as LAND-01.
