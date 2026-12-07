# Stage 1: Orientation

What the agent can learn about which verified ecosystem records are eligible for a one-time credit payment, before it acts.

## Design intent

Ecosystem records carry a status (`enrolled`, `verified`, `rejected`, `expired`, `cancelled`) and, once verified, credits and a settlement quote. A verified record is the only thing the explicit settlement tool will pay. `lat.md/marketing-channels.md#Ecosystem markets` describes verification, the once-guard, NAV and clawback.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | `get_observation` surfaces ecosystem records; settlement tool is in the registry (`tools/registry.ts:203`) |
| Reachable | Yes | `settle_ecosystem_credits` has phase `*` (`advanced-systems.ts:1793`) |
| Executed | source-verified | no probe |
| Effective | Yes for explicit path | `advanced-systems.ts:1804-1845` |
| Observable | Partial | record state returned in tool data; no notice index of settleable records |
| Settled/durable | Yes | note persisted on the record (`1845`) |
| Repeatable | Yes | idempotent guard (`1807`) |

## Trace

- Record shape and optional settlement fields: `src/farmbench/engine/ecosystem-markets.ts:16-33`.
- Enrollment tools: `enroll_ecosystem_market` (catalog 3-5 year term, `advanced-systems.ts:1576-1703`) and `enroll_ecosystem_market_season` (one-year term, `programs.ts:1013-...`).
- Verification tool: `verify_ecosystem_credits` (`advanced-systems.ts:1705-1783`) → `verifyEcosystemCreditsFromState` (`ecosystem-markets.ts:498`).

## What works

The agent can discover a program, enroll, verify, and then see a `verified` record with `creditsIssued` and `settlementQuoteCents`.

## What is broken or missing

The agent has no single view that lists "verified and unsettled" records with the enabling tool. It must infer settleability from record status and remember the note field. This is a minor observability gap rather than a blocker.

## Fix

Add a read projection that lists verified-unsettled records with `enablingTool: settle_ecosystem_credits` and the expected `paymentCents`.
