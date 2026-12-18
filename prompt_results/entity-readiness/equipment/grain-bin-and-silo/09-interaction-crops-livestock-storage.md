# Stage 9 — Interaction with crops, livestock and storage

**Stage verdict: Fully functional.** Stored grain remains a crop lot: persisted storage days and conditions degrade grade, mycotoxin ≥50 forces sample grade at every grain outlet, mixing loss is apportioned by `binMixingSpoilageShare`, and feed diversion consumes the same lot rather than duplicating bushels. The human-safety gate refuses unsafe entry with a specific non-destructive code.

Persona: seed `gb-audit-2026` (analysis lens), standard ruleset, opening state, 365-day horizon. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Days in store degrade persisted grade | `crop-quality.ts#grainGradeAfterStorageDays:2838-2864`; `market-system.ts:245-259` | source-verified |
| `advanceStoredCropQuality` runs at Night from agronomy | `crop-quality.ts:1264-...`; `agronomy.ts:2196` | source-verified |
| Mycotoxin ≥50 → sample at all outlets | `drying.ts#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD:1238`, `#effectiveGradeForLot:1382-1473`; callers `logistics.ts:1741`, `markets.ts:811`, `market-channels.ts:187`, `engine/markets.ts:865` | source-verified |
| Mixing loss apportioned by share | `drying.ts:652-660`; `storage-logistics.ts#binMixingSpoilageShare:1217-1223` | source-verified |
| Feed diversion consumes real inventory | `storage-logistics.ts#consumeInventoryQuantity:873-918`; livestock ration paths | source-verified |
| Entry gate refuses <19.5% O2, crusted, no harness, no observer | `drying.ts#binEntryAllowed:1863-1877`; `bin-entry.ts#performBinEntry:207-291` | source-verified |
| Refusal is non-destructive with specific code | `bin-entry.ts:242-263` (`BIN_ENTRY_DENIED`, `enablingTool: manage_storage`) | source-verified |

## Complete trace

- **Exposed.** `manage_storage enter_bin`, `assign_bin_observer`, `get_bin_safety_status`, grain sale tools and livestock feed tools are provider-visible (source-verified).
- **Reachable.** `enterBin` resolves `resolveBinEntryInput` then `performBinEntry` (`storage.ts:1026-1054`); observer assignment via `assign_bin_observer` (`storage.ts:1056+`) (source-verified).
- **Executed.** `performBinEntry` computes `crustedGrain` from persisted wet clock, calls `binEntryAllowed`, ignores caller attestations, and records the outcome (`bin-entry.ts:207-291`) — source-verified. On a high dust index, `recordBinEntry` posts a `losses`/`inventory` entry and marks `smoke_damaged` (`:382-440`) — source-verified.
- **Effective.** Grade aging thresholds: US No. 1 → No. 2 at 60 d, No. 3 at 120 d, sample at 240 d; storage-sensitive ×1.5 (`crop-quality.ts:2847-2863`) (source-derived). Mycotoxin sample grade is enforced by the shared `effectiveGradeForLot` at each sale outlet (source-verified). Feed diversion decrements the same lot (source-verified).
- **Observable and recoverable.** `binSafetyStatus` publishes risk, advisory/loss flags and `enablingTool: bin_entry` (`bin-entry.ts:294-341`); `get_bin_safety_status` tool at `infrastructure.ts:508+` (source-verified). Denial reasons name the specific failed gate and point to `manage_storage` (source-verified).
- **Settled and durable.** Denied entry does **not** book the $50 incident cost; it files a denial notice only (`bin-entry.ts:242-263`), leaving cash/condition/inventory unchanged. Allowed high-risk entry posts balanced ledger lines (`:403-411`) — source-verified.
- **Repeatable and economical.** Entry records bounded to 40 (`bin-entry.ts#MAX_BIN_ENTRIES:140`); historical records survive lot sale (`:452`) — source-verified. Economics not probed.

No open finding for this stage. Note the grain-in-silo interaction is blocked by the identity seam in stages 1/2, not by the crop/livestock loop.

Resolved since prior audit: "binEntryAllowed and mycotoxinRiskIndex are dormant helpers" is resolved — live callers exist at `bin-entry.ts:210, 164` and at each sale outlet. Not re-reported.

Back to the [index](README.md).
