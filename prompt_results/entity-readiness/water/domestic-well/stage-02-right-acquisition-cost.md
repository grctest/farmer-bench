# Stage 2 - Right acquisition and cost

**Stage question:** Does `buy_water_right` create `WR-<fieldId>` and `WELL-<fieldId>` with a handler-derived price, expiry and capacity, and can a caller forge a larger limit or longer term?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (implicit free well - DW-01) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| `buy_water_right` is registered once, phase M/A/E, requires field and source | `src/farmbench/tools/registry/water.ts` (316-512); `src/farmbench/tools/registry.ts#withRequiredArgs` | source-verified | confirmed |
| Price = limit×2,500×years + flow×100×years + field.acres×1,000 | `#buy_water_right` (366-370) | source-verified | confirmed |
| For domestic_well on 40 ac, 1 year: 25×2,500 + 150×100 + 40×1,000 = 117,500¢ | arithmetic from the above | source-verified arithmetic | confirmed |
| The caller `acres` input is validated but ignored; the right always covers the field | `#buy_water_right` (337-344, 359-365); `src/farmbench/engine/water-rights.ts#acquireWaterRight` (245-253) | source-verified | confirmed (WF-01 resolved) |
| Caller cannot set annual limit or expiry; years are capped | `#buy_water_right` (345-358); `#acquireWaterRight` (245-253) | source-verified | confirmed |
| Right id is `WR-<fieldId>`, well id `WELL-<fieldId>`; expiry = year + max(1, years) | `water-rights.ts#permitId` (101-103), `#wellId` (106-108), `#acquireWaterRight` (245-252) | source-verified | confirmed |
| Cash and ledger post once (land debit, cash credit) | `#buy_water_right` (455-476) | source-verified | confirmed |
| A free implicit right/well is created on feature-supported parcels before any purchase | `water-rights.ts#ensureFieldWater` (180-216), `#defaultRight` (142-154), `#defaultWell` (157-166) | source-verified | **DW-01** |
| Buying domestic_well after the implicit well is a 3,000→138 downgrade, allowed with a warning by default | `#buy_water_right` (424-440, 497-512); `#parityWellCapacityLpm` (57-88) | source-verified | **DW-01/DW-02** |

## Trace

`buy_water_right{fieldId, sourceId:'domestic_well', years}` → source lookup → acres ignored → cost 117,500¢/yr on 40 ac → cash check → `acquireWaterRight` (right 25 ML, expiry, well 138 LPM, 1.8 kWh/ML, 0.65 efficiency) → tariff stamped → ledger.

## Gaps

- **DW-01:** the implicit well makes the purchase optional on supported parcels and a downgrade after first use.
- **DW-02:** the downgrade refusal is opt-in.
