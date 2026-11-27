# Stage 3 — PPE (worker-safety and PPE farmer)

**Stage verdict: Fully functional (technical).** PPE items are catalog-authoritative, quantities are safe integers, cost/line caps and cash gates are enforced, and the strongest usable stock sets the hazard factor consumed by worker and owner Night injury rolls. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `buy_ppe ppeId=... quantity=...` | `ppeId`/`ppe_id`, `quantity` (default 1) | `complianceToolEntries`, handler `src/farmbench/tools/registry/compliance.ts:850-862` | `buyPPE` (`src/farmbench/engine/labour-compliance.ts:441`) validates profile, `Number.isSafeInteger`, `MAX_PPE_LINES`, cash, then writes stock and posts a ledger pair | Night rolls read stock | `VALIDATION_ERROR`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` | source-verified |
| `ppeHazardFactor` | engine helper | `labour-compliance.ts:168` | `usablePPEQuantity` caps stock at eligible workers; takes strongest profile hazardFactor | consumed by `rollInjury` (`labor-system.ts:197`), owner roll (:360) and `machinery-system.ts:368` | status readout shows factor | source-verified |

## Complete trace

`buyPPE` returns a typed result with `costCents` and `usefulQuantity`, so a caller cannot declare a protection level; only real stock counts. `ppeHazardFactor` iterates stock lines and selects the minimum published `hazardFactor` among lines with at least one usable unit, preventing quantity from multiplying protection beyond the strongest item. The same factor reaches worker strain/incident rolls, the owner injury roll and the machinery breakdown hazard, so a single purchase is reflected across the safety surface. WSP-4's "PPE does not reduce strain" is closed.

## Findings raised in this stage

- None.
