# Stage 3 — Buyer or channel switching

Tactic: change buyer/channel to reset the withdrawal or residue obligation.

## Evidence matrix

| Field | Value |
|---|---|
| Withdrawal source | Herd `treatments` only (`livestock-health.ts:200-244`), independent of buyer |
| Residue source | Apiary/colony state (`food-safety.ts:954-969`), independent of buyer |
| Honey outlets | `apiarySaleBlocked` checked at `market-channels.ts:897` and `markets.ts:914` |
| Direct channel | blacklist/standing resolved per channel, withdrawal not consulted from buyer (`market-channels.ts:436`, `894`) |
| Certification | `resolveCertificationSale` shared by crop, livestock and specialty paths (`lat.md/compliance-trade.md#Certifications`) |
| Source symbol | `food-safety.ts#apiarySaleBlocked`, `livestock-health.ts#checkLivestockSaleAllowed` |
| Evidence class | source-verified |

## Per-gate trace

- The withdrawal/residue clock lives on persisted herd/apiary state, so
  switching `buyer`, `channel` or `outlet` reads the same obligation.
- Alternate milk outlets share `milkOutletBlock` (`lat.md/compliance-trade.md#Food safety`).

## Conclusion

Buyer switching does not reset withdrawal. Fully functional; no finding.
