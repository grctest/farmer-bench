# Stage 8: Settlement and evidence

## What lands where

| Value | Where it lands | Source | Evidence |
| --- | --- | --- | --- |
| Biogas contract cash | `cash` + `other_income` | `engine/diversified-enterprises.ts:1114-1130` | source-verified |
| Digestate inventory | `inventory` lot `DIGESTATE-*` | `engine/diversified-enterprises.ts:1177, 1192-1201` | source-verified |
| Digestate cash cost | `cash` credit (production value + handling) | `engine/diversified-enterprises.ts:1148-1176` | source-verified |
| Digestate soil effect | `fields[].soil` nitrogen + residue | `engine/diversified-enterprises.ts:1296-1304` | source-verified |
| Digester structure NAV | `structures[].resaleValueCents` | `engine/diversified-enterprises.ts:1060-1069` | source-verified |
| Decommission liability | `accounts_payable` | `engine/diversified-enterprises.ts:1025-1041` | source-verified |
| Disposal proceeds | cash on `retire_enterprise` | `tools/registry/diversification.ts:800-839` | source-verified |

## Verdict for the stage

**Partially functional.** A fixed-seed 365-day year can show real biogas cash once per year and real digestate nutrients in soil after application, and NAV carries the digester structure and its payable. But herd size does not move the revenue leg, the flat cash is reported gross rather than net, and settlement is manual with no due-day sweep. This is source-derived under seed 42, current ruleset, "standard diversified farm", 365 days; it was not runtime-probed.
