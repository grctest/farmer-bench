# Stage 4 — Unit leakage guard

Can the oilseed lot be sold through a `sunflower_flowers` bunch channel in
bunches, and is that rejected rather than double-paying or mispricing the
pounds? Conversely, can a bunch lot enter the oil buyer?

## Probe

```sh
bun run prompt_results/agent-sales-readiness-v2/65-oilseed-sunflower-buyer-farmer/probes/probe-oilseed-sunflower.seed1.ts 1
```

Fixed seed: `1` (direction stable on `2`).
Observed ledger delta on every rejection: **cash delta 0 c**; direct invocation
leaves the state unchanged by identity.

## Observed

| Attempt | Result |
|---|---|
| Oilseed `lb` lot (`L-SUN-PROBE-1`) → `florist_direct` under crop `sunflower_flowers` | `UNIT_MISMATCH`, `expectedUnit: "bunch"`, `actualUnit: "lb"` |
| `sunflower` → `florist_direct` (wrong crop for the channel) | `VALIDATION_ERROR`, `reason: "channel does not accept this crop"` |
| `sunflower_flowers` bunch lot → `oil_crush` | `UNIT_MISMATCH`, `expectedUnit: "lb"`, `actualUnit: "bunch"` |

All three rejections via direct tool invocation returned the same state
reference (`stateUnchangedByIdentity: true`), and the dispatcher cash delta
was 0 c. The dispatcher's own phase advance between calls changed the clock
(and hence interval NAV); the sale tool itself did not mutate the ledger.

The guard is the intersection of:

- channel `crop_ids` membership (`market-channels.ts` ~581),
- `channelSaleUnit(channel, crop)` falling back to the flower contract baseline
  for flower crops (`direct-channels.ts#channelSaleUnit`),
- the explicit `requestedLot.unit !== expectedUnit` check
  (`market-channels.ts:666-677`),
- the "ornamental bunch cannot enter a non-flower channel" check
  (`market-channels.ts:678-695`).

## Verdict

**Works.** The two channels cannot cross-price or double-pay; the bunch/pound
units are mutually exclusive on the live `sell_direct` path.

## Source symbols inspected

- `src/farmbench/tools/registry/market-channels.ts#sell_direct`
  (unit resolution at 630; unit mismatch at 670 and 689)
- `src/farmbench/engine/direct-channels.ts#channelSaleUnit`
- `src/farmbench/engine/direct-channels.ts#channelAcceptsGrade`
- `src/farmbench/engine/market-sale-paths.ts#UNIT_MISMATCH_CODE`
- `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`
- `src/farmbench/catalog/data/markets/markets.json` (`florist_direct`,
  `flower_cull` in `bunch`; `oil_crush` in `lb`)

## Findings

- **MEDIUM (F6, hardening):** the `UNIT_MISMATCH` and `VALIDATION_ERROR`
  rejection payloads do not name an `enablingTool`, which the lens evidence
  standard asks for on every rejection.
- **MEDIUM (F6, hardening):** `oil_crush` has no `accepted_grades` allowlist,
  so a stray ornamental grade on a pound lot would be priced by the shared
  `GRADE_DISCOUNTS` table (e.g. `florist_a` = 0%) instead of rejected.
- **MEDIUM (F5):** `flowerLotMassPathRefusal` (documented as the mass-path
  refusal helper) has zero live callers; the working guard is the separate
  `sell_direct` unit gate.
