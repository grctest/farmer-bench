# Stage 8 - Settlement and evidence: does the value land?

## Source-traced value flow

1. Build: `equipment` +2,000,000 / `cash` -2,000,000; `accounts_payable` +200,000 (`buildDigester`).
2. Annual: `cash` +1,000,000 / `other_income` +1,000,000; `inventory` +digestateValue / `other_income` +digestateValue; `cash` -digestateValue; `cash` -digestateCost (`settleBiogasRevenue`). Once key `biogas-settlement:<lifecycle>:<year>`.
3. Soil: `fertilizer` debit / `inventory` credit on application; `field.soil` nitrogen and residue increase (`applyDigestate`).
4. Disposal: `cash` +proceeds / `other_income` +proceeds; `accounts_payable` -liability / `cash` -liability (`retireDiversifiedEnterprise`).

The value lands in cash, inventory, accounts payable and soil nutrient state - all of which feed NAV through the ledger and soil valuation. It is not notice-only.

## Fixed-seed evidence

The prompt asks for a `--seed 1` 365-day probe. This batch is source-only, so no probe was run and no observed transcript is claimed. Runtime is **not re-probed**. A reproducible probe would be: seed 1, buy to ≥100 head, `build_digester`, `settle_biogas_revenue`, `apply_digestate` on a field, then `get_enterprise_status` (lastSettledYearIndex, digestate lots) and `get_fields` (soil nitrogen).

## Assessment

Settlement is once-keyed and replay-safe by inspection. Two informational notes: annual settlement has no day gate (F7), and `settle_biogas_revenue`'s tool response reports a flat cash figure that the ledger does not support (F2).
