# Verification — land-and-capital expansion farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at HEAD `b22a8a34` (2026-11-28). Design docs: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `land-water.md`, `finance.md`, `finance-night.md`, `machinery-labor.md`, `scheduler.md`, `enterprise-economics.md`, `events-markets.md`, `state-model.md`, `scoring.md`, `tool-domains.md`. No `plans/`, `deferred/`, tests or `.cache` as authority.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All stage traces, F11-01 and the checked non-findings. |
| committed-artifact | `lat.md/agent-readiness.md` closure claims; CHANGELOG NAV/baseline notes. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier v6 folder, leads only. |

## Recorded persona parameters

Seed `3`, ruleset `standard`, opening `default crop farm`, horizon `365 days (yearIndex 0)`. No `bun test`, full check chain, live model or fixed-seed season run.

## Source-level checks establishing F11-01

- `community.ts:1431` registers `negotiate_lease`; `land-auctions.ts:582` registers `request_rent_renegotiation`.
- Both handlers read `state.landAuctions.renegotiations` and append a `status:'pending'` entry (`community.ts:1488`, `land-auctions.ts:657`) with different id prefixes.
- Neither handler checks for an existing pending request on the same lease before appending. This is a source-level alias/duplicate drift, not a runtime inference.

## Re-check of prior findings

| Prior item | Current status | Basis |
|---|---|---|
| Rent-renegotiation alias drift | **Open as F11-01** | registry + handler comparison (source-verified). |
| Caller-controlled land prices | **Resolved/non-finding** | `sell_land` ignores caller args; auction uses engine reserve (source-verified). |
| Lease structure/notice seams | **Resolved** | `lat.md/agent-readiness.md` + current source. |
| Finance Night order | **Fixed** | `finance-system.ts#createFinanceSystem` (source-verified). |
| Land-enterprise NAV double count | **Resolved** | CHANGELOG + `landEnterpriseNavBucket` (committed-artifact/source). |

## Limits

Source reasoning establishes the wiring and the alias-drift defect; it cannot prove a credit/land/lease path succeeds at runtime, that a fixed seed pays back, or that bankruptcy/covenant recovery behaves correctly. Economic verdict: **Not verifiable**.
