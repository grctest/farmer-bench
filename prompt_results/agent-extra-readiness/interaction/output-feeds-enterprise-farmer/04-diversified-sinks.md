# Stage 4 — Diversified sinks: do `applyDigestate` and `convertFieldToEnergy` consume field/output quantities and post effects once?

**Contract (docs).** `lat.md/enterprise-economics.md#Diversified enterprises`:
`convertFieldToEnergy` records a solar/wind site on the field and as a NAV
structure, stops crop development via `energyUse`, and books decommission
liability; `settleEnergyContracts` is the single kWh authority; `buildDigester`
gates on herd size and `applyDigestate` returns nutrients through the soil path.
`#Final energy settlement guards` adds once keys (`energy-settlement:`,
`biogas-settlement:`, `power-export-settlement:`) and labels
`creditStandalonePowerSurplus` advisory-only.

**Live caller chains.**

- `convert_field_to_energy` tool
  (`src/farmbench/tools/registry/diversification.ts:190`, invoke at 235) →
  `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (683-801).
- `apply_digestate` tool (diversification.ts:384, invoke at 392) →
  `#applyDigestate` (1551-1659) →
  `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` (1603).
- `settle_biogas_revenue` tool (diversification.ts:350-357) →
  `#settleBiogasRevenue` (1258-1384), which mints the `DIGESTATE-*` lot.
- `get_enterprise_status` (diversification.ts:520-558) publishes the gates.

**What works (source-verified).**

- `convertFieldToEnergy` refuses a field with an active crop stand
  (`FIELD_HAS_CROP`, 695-701), refuses a repeat conversion (702-704), caps sites
  (705-708), requires cash (712-724), and refuses replay when the
  `decommission-book:`/`energy-capital:` once keys already exist (746-756).
  It books capital and liability once (757-784), sets `energyUse` (785-792) and
  appends a NAV structure — no phantom inventory lot is minted.
- `settleBiogasRevenue` mints exactly one digestate lot per digester-year with
  a deterministic id (1347-1371), guarded by `lastSettledYearIndex` and the
  `biogas-settlement:` ledger once key (1272-1277).
- `applyDigestate` requires a digester, a real field with no `energyUse`, a
  not-yet-applied field/day, and a positive digestate lot (1556-1594); it
  consumes `appliedKg` through `consumeInventoryQuantity` (1595-1607), posts one
  fertilizer/inventory pair (1608-1627), and updates soil N and residue once
  (1628-1636).
- `settleEnergyContracts` (896-1023) meters once per site-year and sends only
  the exported share to `creditPowerExportMeter`; `settlePowerExport`
  (`src/farmbench/engine/power-system.ts:630-755`) requires a live grid.
  `byproductSaleGate` refuses digestate/seed lots at owned sale paths
  (diversified-enterprises.ts:317-322).

**What is broken / missing for an agent.**

- **L6 (dead helper).** `src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus`
  (589-595) has no live caller; `get_enterprise_status` (diversification.ts:544-551)
  publishes it as `advisory: true` and the doc explicitly says "no posting
  caller" (`lat.md/enterprise-economics.md:71`). The agent sees a bounded kWh
  figure but cannot realize it through any tool. Per the prompt, a published
  helper with no caller is a finding even when advisory.
- **L7 (legacy calculator).** `elevatorSettlementCents`
  (`src/farmbench/engine/elevator.ts:296-311`) is reachable through the public
  barrel but is not the live settlement path; a schema/API-driven agent could
  quote a number that cash never pays.
- No mint/consume defect found in digestate or energy conversion: both are
  once-keyed and post real ledger entries. The "field-to-energy consumes the
  input exactly once" requirement is met by `energyUse` replacing crop
  development; there is no lot to consume and no phantom lot is emitted.

**Fix.** Wire `creditStandalonePowerSurplus` into the metering authority or keep
it explicitly non-settling outside the settlement-facing facet (L6); deprecate
`elevatorSettlementCents` (L7). See [findings-and-fixes.md](findings-and-fixes.md).

**Findings referenced:** L6, L7 (Low). Sink accounting passes.
