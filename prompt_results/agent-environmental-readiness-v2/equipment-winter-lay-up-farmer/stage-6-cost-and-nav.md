# Stage 6 — Cost and NAV

Question: is lay-up cost settled and balanced against damage avoided?

## Design intent

`lat.md/scoring.md#NAV and outcomes`: NAV is the single source of truth; `lat.md/machinery-labor.md` prices storage and repairs.

## What works

- Lay-up cost is a balanced ledger posting: `repairs` debit / `cash` credit for 8,500 cents (`tools/registry/machinery-logistics.ts:751-767`; night pass equivalent `machinery-system.ts:1006-1023`). Cash is recomputed from the ledger (`:780-782`).
- Damage avoided is real and lands in the same value terms: `applyMachineColdExposure` reduces `resaleValueCents` from `fullConditionValueCents` (`machinery-system.ts:1105-1107`), and machine resale is a scored NAV asset (`scoring.ts#collectRawSums:385-386`, with forced-liquidation haircut in `FORCED_LIQUIDATION_HAIRCUTS`).
- `get_machinery_status` exposes `fullConditionValueCents`, `conditionAtResaleCents`, `bookValueCents` (`tools/registry/machinery.ts:291-297`), so an agent can compare the $85 cost against the preservation of resale value.

## What is broken / missing

- There is no engine-computed `damageAvoidedCents` or lay-up ROI readout: the agent must compare two hypothetical states itself. `lay_up_machine` result data only returns `costCents`, `layUpDay`, `daysUntilFreeze` (`machinery-logistics.ts:801-806`).
- The machine condition/resale bucket receives no environmental-quality adjustment (unlike structures in `scoring.ts#environmentalQualityBreakdown:273-283`), so the only NAV channel is the direct resale figure — consistent, but not surfaced as a separate auditable line.
- Because the cost is flat and the damage is capped (stage 5), the break-even point is not published and may not hold for low-value machines.

## How to fix

- Return a `damageAvoidedEstimateCents` (based on `machineColdExposureLossPct`, forecast freeze days and `fullConditionValueCents`) in `lay_up_machine` data and in `get_machinery_status`.
- Publish a `machineryConditionCents` line in `environmentalQualityBreakdown` for an auditable NAV reconciliation.
