# Gate 8 — Valued and refused correctly

Verdict: **Partially verified**.

| Outlet | Consumes persisted truth | Symbol | Evidence |
|---|---|---|---|
| Loader/attachment resale | condition | `resaleValueAtCondition` (`engine/machinery.ts:488`) | source-verified |
| Auction | condition/history | `auctionRealisedGrossCents` (`:1822`) | source-verified |
| Structure repair basis | full-condition value | `assetFullConditionValueCents` used `tools/registry/machinery-repair.ts:496` | source-verified |
| NAV | structures/machinery haircuts | `computeNav` (`engine/scoring.ts:777`) | source-verified |

Attachment relabel / caller condition override bypasses were not executed; no laundering is claimed.
