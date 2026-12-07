# Stage 3 — PPE

Goal: `buy_ppe ppeId=... quantity=...`; verify item authority, integer stock, cost, line
caps, strongest-stock hazard factor and measurable effects on worker Night injury rolls.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `buy_ppe` in the compliance registry (`src/farmbench/tools/registry/compliance.ts#complianceToolEntries`) |
| Reachable | Pass | catalog id + cash gate (`INSUFFICIENT_FUNDS`, `src/farmbench/engine/labour-compliance.ts:501-503`) |
| Executed | Pass (source) | `buyPPE` validates id/integer quantity, merges stock, posts `equipment`/`cash` (`labour-compliance.ts:487-542`) |
| Effective | Partial | `ppeHazardFactor` takes the strongest line, but only checks that one unit is usable (WSP-02) |
| Observable | Pass | `ppeStatus` reports eligible workers, factor and per-line allocation (`labour-compliance.ts:216-235`) |
| Settled/durable | Pass (source) | cost posted once; stock persisted |
| Repeatable | Partial | line-cap check rejects a valid merge (WSP-03) |

## Trace

- **Catalog:** `PPE_PROFILES` — respirator 4,500c/0.5, gloves 1,200c/0.8, goggles
  900c/0.85, hearing 1,500c/0.9, applicator respirator 6,500c/0.35, cut gloves
  2,800c/0.6, fall harness 12,000c/1 (`labour-compliance.ts:132-164`).
- **Caps:** `MAX_PPE_LINES` = 12.
- **Night effect:** `rollInjury` uses `ppeStatus(state).factor` in `ergonomicInjuryRate`
  and `safetyIncidentRate` (`src/farmbench/engine/labor-system.ts:229,231-236,254`).
- **Source symbols:** `buyPPE`, `ppeHazardFactor`, `usablePPEQuantity`, `ppeStatus`.
- **Evidence class:** source-verified.

## Defects

- The hazard factor does not scale with coverage: `usablePPEQuantity` caps a line at the
  crew size, but `ppeHazardFactor` only tests `> 0`, so one respirator gives the whole crew
  the 0.5 factor (WSP-02).
- At 12 existing lines, buying more of an already-stocked id is rejected even though it
  would merge (WSP-03).

Verdict: **partially functional**. Runtime: not re-probed.
