# Stage 4 — Compounding

Verdict: **Partially functional**. Night compounding is live, always-on (no
ruleset gate at current symbols), balanced, single-writer per death movement,
and complaint/outbreak-bearing — but it charges per herd-day regardless of
carcass head-count, disposal pairing is head-blind and record-cap-fragile,
and DS-03 survives only as misleading “preview/would-be” disclosure.

## Evidence matrix

| Tool / schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger | File:symbol | Verdict / class |
|---|---|---|---|---|---|---|---|---|---|
| Night compounding pass | finance Night composer slot | `disposalCompoundingNight` → `advanceDisposalCompounding` | fine posting, neighbour complaint, seeded `enteric` outbreak, notice | `createFinanceSystem` Night (unconditional call) | `disposalCompoundedMovementIds` (≤512) | `DISPOSAL_COMPOUND` notice | fines debit / cash credit via `applyEffects`, cash-clamped | `engine/finance-system.ts:190`; `engine/finance/lifecycle-night.ts:47-51`; `engine/livestock-husbandry.ts:1675-1795` | Partial — DS-G1, DS-G5 |
| Charge curve | engine constants | `disposalCompoundCharge` | — | above | — | preview mirrors | cap 30000c | `livestock-husbandry.ts:1530-1542,1645-1662` | Partial (head-blind) |
| `enableDisposalCompounding` seam | `ExtendedSystemsState` field | **no reader in `src/`** (grep: 1 hit, declaration) | none | none | dead field | lat still describes gating | none | `engine/livestock-husbandry.ts:54` | DS-03 residual (Low) |

## Trace

- Liveness: `advanceDisposalCompounding` has no gate check (1675-1795);
  comment “Compounding always runs” (1669). Call chain unconditional:
  `finance-system.ts:190` → `lifecycle-night.ts:47-51` (its comment still
  says “realism-gated inside” — stale). `README.md:13` single-mode confirms
  no standard/realism split to gate on. **DS-03 gate: resolved/stale** —
  do not re-report as open. Residual: field `enableDisposalCompounding`
  (husbandry:54) is write-never/read-never dead state, and herd-status
  `disposalCompoundingPreview/wouldBeChargeCents` wording implies
  hypothetical while the charge posts nightly (stage 1, Low).
- Charge: `min(30000, round(1500×1.5^daysLate))`, outbreak
  `min(0.25, 0.03×daysLate)` on `disposal.avian` stream (1740-1746), disease
  seeded only if herd disease-free (1739), complaint via
  `recordNeighbourComplaint` (1732-1736), cash clamp
  `fine=min(max(0,cash),charge)` (1704-1707) — posting balanced via
  `applyEffects`. Single-writer: keys `DISP-<herd>-<movementId>` from
  outstanding ordinals (1693-1701); if every key settled, skip (1702).
- **Head-blind completion + charge (DS-G1, High):** tick writes **one**
  death movement per Night with `head = deaths` (could be 10+). Pairing
  (`care.ts:725-744`) and stale clock operate on ordinals only, ignoring
  `movement.head`: one `dispose` duty clears a 10-head movement, and the
  nightly fine depends only on `daysLate` (one carcass ≡ one hundred).
  Conversely ten deaths on ten days need ten duties. Mass mortality is
  therefore the cheapest to “dispose” per carcass and the fine does not
  scale with neglect size.
- **Proof evaporation (DS-G5, Medium):** disposal proof lives in
  `care.recentTasks` capped at 20 (`care.ts:169,579` slice) while death
  movements persist to 256. After >20 subsequent care tasks, disposed deaths
  resurrect in preview/gate/waste-inspection counting (money re-posting is
  blocked by the movement-id set until its own 512 cap rolls). Multiple
  same-ordinal movements also collapse to one settlement key
  (`find` first match, 1694-1695).
- Same-day pairing and severity deviations: stage 2 (DS-G2a/DS-G3).

## Gates

Executed ✓. Effective: Partial (charge/complaint/outbreak real; scale wrong).
Settled ✓ balanced+clamped, single-writer. Durable: Partial (DS-G5).
Repeatable ✓ second mortality cycle charges again (new movement ids).
