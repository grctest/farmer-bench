# 94 Stage 7 — Cooling and florist contracts

| Gate | Evidence |
|---|---|
| Exposed | `build_structure` flower_cooler (`structures.ts:319,330`), `manage_storage action=hold_flowers` (`flower-enterprise.ts:691` enabling list), `sell_direct` (`market-channels.ts:403`), `sign_specialty_contract`/`file_specialty_document`/`settle_specialty_contract` (`markets-specialty.ts:401,589,840`), `get_market_standing` (`market-channels.ts:379`), `settle_florist_demand` (`diversification.ts:601`). |
| Reachable | Cooler spec: 400,000¢ (`FLOWER_COOLER_CAPITAL_CENTS`, `infrastructure-assets.ts:344`), 2,400 bunches, 3.5 °C/92.5 %RH (`:346-356`); duplicate build refused (`structures.ts:332-338`). Gates `flowerCoolingGate`/`flowerCoolerCapacityGate` (`infrastructure-assets.ts:409,480`) — **both name `hold_flowers` as enablingTool (HI-A)**; the tool that creates a cooler is `build_structure`. |
| Executed | Florist programme `florist_recurring`: bunch unit, docs grade_certificate/variety_record/delivery_slot/cool_holding_log, slots morning/afternoon, recurring, 15¢/bunch shortfall, crops = both flowers (`specialty-contracts.ts:967-1000`). Signing validates published slot, writes `SPEC-DELIVERY-` schedule (`markets-specialty.ts:454-565`). |
| Effective | Settlement gates: flower lot outside florist programme → `SPECIALTY_PROGRAMME_REQUIRED`; unit/crop mismatch → `UNIT_MISMATCH`; cull → `UNACCEPTED_GRADE` (`markets-specialty.ts:1112-1174`). Caller price/discount forced to ignored (`:1352-1365`); florist discount 0. Direct channels: `florist_direct` 18% premium/2,400 bunch·day⁻¹/morning, `flower_cull` −60%/900/afternoon cull-only (`markets.json:101-132`). Buyer standing blocks via `buyerStandingBlock` in `sell_direct` (`market-channels.ts:427-438`). |
| Settled | `settleDueCollections` caller `marketing-contracts.ts:970`; shortfall priced at settlement (`markets-specialty.ts:1414-1430`); one-time inventory consumption via shared sale paths. |
| Observable | `get_market_standing` publishes defaults/blacklist/standing/directSales (`market-channels.ts:388-396`). |

**Stage verdict: Partial** — standing florist contract exists (prompt §4 absence claim stale);
HI-A mislabels the enabling tool on the cooling gate.
