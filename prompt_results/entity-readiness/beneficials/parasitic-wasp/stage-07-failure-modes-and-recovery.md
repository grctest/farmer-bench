# Stage 7 — Failure modes and recovery (`parasitic_wasp` re-run)

**Stage verdict:** Partially functional — most rejections specific and non-destructive; expired/duplicate cases lack explicit codes.

**Persona / evidence record.** Fixed seed `rerun-b013-fixed-seed` (recorded only; no public-dispatcher probe, `bun test`, full check chain or live model provider), ruleset `standard` (`catalog/data/run-modes/modes.json`), opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), horizon 365 days (yearIndex 0, days 1–365). Source-first; prior reports used only for finding-ID continuity.

**source-verified** = current `src/`/`lat.md/` direct read; **committed-artifact** = shipped catalog/register/report row as dated evidence only; **runtime-probed** = executed fixed-seed dispatcher probe (none in this re-run); **historical** = superseded prior claim.

## Complete trace (tool → handler → engine → settlement)

| Gate | Current reality | Evidence class |
|---|---|---|
| Exposed | All rejection codes originate in `releaseBeneficials` (`beneficials.ts:130-163`) and are passed through unchanged (`field-work.ts:1388`). | source-verified |
| Reachable | Agent can trigger cap, funds, inventory, crop and product failures through public args. | source-verified |
| Executed | Every early return precedes ledger/inventory/field writes; handler returns original `state`. | source-verified |
| Effective | Codes: `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_INVENTORY`, `INSUFFICIENT_FUNDS`. | source-verified |
| Observable | Failure data echoes fieldId/beneficialId only; no next-tool hint in the rejection payload. | source-verified |
| Settled | No cash, receivable or inventory post on a rejected release. | source-verified |
| Repeatable | Retry after adding cash/lot or removing an expired row succeeds; duplicate is not rejected (BEN-10). | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Six-release cap rejection | `beneficials.ts:141-143` | source-verified | Reproduces |
| Insufficient cash / inventory | `beneficials.ts:151-163` | source-verified | Reproduces |
| Invalid product / crop / field | `beneficials.ts:130-136` | source-verified | Reproduces |
| Expired release rejection | `beneficials.ts:78-87` | source-verified | No explicit code — inactive instead |
| Duplicate release rejection | `beneficials.ts:119-206` | source-verified | Not reproduced (BEN-10) |
| Non-destructive rollback | `beneficials.ts:130-163; field-work.ts:1388` | source-verified | Reproduces |

## Analysis

Recovery paths are state-based, not code-based: add cash, acquire a lot (currently impossible via public tool, BEN-02), or wait for expiry. No rejection mutates ledger, inventory or `field.beneficials`.

## Findings carried by this stage

BEN-02, BEN-10
