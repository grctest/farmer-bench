# Stage 7 — Repair and parts (skid loader)

Repair pricing, parts delay and NAV debit are shared and caller-proof; the skid-loader-specific structure consumer has one gate gap.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Quote | source-verified | `engine/machinery.ts:807-920` express ×1.5, `repairDowntimeDays` 2/4 + parts 0/5/2, yard −1 day and half cash, `repairNetNavCents` debits once through `withRecomputedResale`. |
| Handler | source-verified | `tools/registry/machinery-repair.ts:41-200` refuses a pending repair (`REPAIR_ALREADY_PENDING`), enforces the yard skill ≥0.5 / 4 crew-hour gate, and posts one ledger pair while setting `readyTick`. |
| Spare parts | source-verified | `engine/machinery-system.ts:743-746` `hasSpareParts` reads a `spare-parts` inventory lot; breakdown stamps `partsStatus:'in_stock'|'ordered'` (`:402`). |
| Structure repair | source-verified | `tools/registry/machinery-repair.ts:421-560` `repair_structure` restores structure condition/resale from the stable basis but accepts any construct-capable machine named in state. See struct-spread. |

## Complete trace

- **Exposed** — one `repair_machine` entry plus `repair_structure` where relevant.
- **Reachable** — M/A/E; skill/vendor/parts prerequisites are state-derived.
- **Executed** — condition, `outOfService`, `readyTick` and cash mutate synchronously.
- **Effective** — NAV uplift from `repairValueGainCents` matches the scored bucket.
- **Observable** — `partsStatus`, `repairTimeDays`, `repairVendor` in status.
- **Recoverable** — a rejected quote leaves cash and condition unchanged.

## Stage verdict: **Partially functional**

Applicable findings: struct-spread.

No dispatcher or engine run was executed for this audit; every row above is a direct read of current `src/` (source-verified) or a dated design document (committed-artifact). Runtime success for this entity is **not re-probed**.
