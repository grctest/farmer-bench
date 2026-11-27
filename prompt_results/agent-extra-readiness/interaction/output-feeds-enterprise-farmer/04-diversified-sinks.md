# Stage 4 — Diversified sinks

Persona step: confirm digester digestate and field-to-energy actually consume field/output quantities and post effects once.

## Source-verified live chains

`applyDigestate` — `tools/registry/diversification.ts:456` → `engine/diversified-enterprises.ts#applyDigestate` (1092–1181):
- requires a digester (`PRECONDITION_FAILED` + `enablingTool:'build_digester'`),
- refuses repeat same-day application per field via `field.lastDigestateYearIndex/lastDigestateDay` (`ALREADY_APPLIED`, 1110–1124),
- finds a positive digestate inventory lot (`NO_DIGESTATE_INPUT`, 1125–1135),
- consumes `appliedKg` through `consumeInventoryQuantity` (1144–1148) and posts `fertilizer`/`inventory` ledger entries once (1149–1168),
- applies N and residue to soil and stamps the day/year (1169–1177).

`convertFieldToEnergy` — `tools/registry/diversification.ts:179` → `engine/diversified-enterprises.ts#convertFieldToEnergy` (559–678):
- refuses a field with a standing crop (`FIELD_HAS_CROP` + `terminate_crop`) or already converted (`ALREADY_CONVERTED`),
- posts capital (`equipment`/`cash`) and decommission liability (`losses`/`accounts_payable`) (607–632),
- stamps `field.energyUse`, appends an `EnergySite` and a NAV-bearing structure (633–673).

## What works / what is broken

- **Works**: both are real mutations with balanced ledger postings; digestate is single-shot per field/day and consumes a real inventory balance; energy conversion has no phantom lot.
- **Broken / missing**: the prompt's "field-to-energy consumes the input exactly once" does not map to this mechanic — no inventory lot is consumed; the "input" is the field itself (development stops via `energyUse`, consumed by `agronomy.ts#createAgronomySystem` at lines 842–848). Recorded as a doc/mechanic mismatch, not a defect. `creditStandalonePowerSurplus` is explicitly advisory-only with no posting caller (`lat.md/enterprise-economics.md#Final energy settlement guards`), so an agent must use metered export to realise cash.
- **Fix**: state in `lat.md/enterprise-economics.md#Diversified enterprises` that energy conversion consumes field development, not an inventory lot, and that standalone surplus is advisory-only. No source change required for the sink mechanics.
