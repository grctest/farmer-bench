# Produce-holding grade-decay farmer

Audit of perishable vegetable and fruit lots after harvest: holding-time decay, catalog profiles, clamp/cool conditions, grade settlement and the profit counterfactual.

## Fixed setup

- Seed: `42`
- Ruleset: current single ruleset (`realism_v1`)
- Opening scenario: `standard diversified farm`
- Horizon: `365` days
- Runtime: **not re-probed** (no dispatcher probe authorized; source and committed artifacts only)

Evidence labels: `source-verified`, `committed-artifact`, `runtime-probed`, `historical`.

## Overall verdict

**Partially functional.**

Enhancement pass: original verdict `Partially functional` -> enhanced verdict
`Partially functional` (unchanged). Counts after re-verification: confirmed 3,
corrected 0, invalidated 0, new 1.

The produce holding loop is wired: harvest stamps a produce storage record, `hold_produce` records real temperature and humidity, and the Night agronomy pass applies the catalog-derived decay to persisted grade and value. The consolidated observation still does not publish a produce holding row with holding hours and projected grade, and the Night write-down does not post a matching ledger entry. No paired clamp counterfactual exists.

## Technical vs economic result

- **Technical:** `produceHoldingProfileForCrop` selects from `grain-handling.json` by persisted crop id; `produceHoldingLoss` is applied on Night and its result is written to `lot.grade`, `lot.valueCents` and `storageQuality.storageLossPct`.
- **Economic:** A cool, humid hold lowers the computed loss and can keep a premium grade, while warm/dry/wet holds raise it. The value write-down reaches NAV but not the ledger. No fixed-seed profit delta was runtime-probed.

## Stage index

| Stage | Document | Verdict | Summary |
|---|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional | Conditions and risk fields exist; projected grade is not in the consolidated observation. |
| 2. Profile | [stage-2-profile.md](stage-2-profile.md) | Fully functional | Catalog profile selected by persisted crop id, not caller label. |
| 3. Decay | [stage-3-decay.md](stage-3-decay.md) | Partially functional | Grade/value persist on Night; no ledger write-down. |
| 4. Clamp | [stage-4-clamp.md](stage-4-clamp.md) | Fully functional | Cool/humid conditions reduce loss; root clamp condition is priced. |
| 5. Profit | [stage-5-profit.md](stage-5-profit.md) | Not verifiable | No paired clamp counterfactual was run. |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md).

- Critical: 0
- High: 0
- Medium: 2
- Low: 2

## Verification

See [verification.md](verification.md).
