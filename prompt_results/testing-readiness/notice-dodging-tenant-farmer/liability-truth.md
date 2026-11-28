# Liability truth

**Docs:** `lat.md/scoring.md#NAV and outcomes`, `lat.md/finance.md#Obligations, tax, and bankruptcy`. **Source:** `engine/scoring.ts:597,679,729,1146,1208`, `engine/scoring.ts:109`. Evidence `S`.

## Intended behaviour

Unpaid rent and crop-share obligations must remain in NAV as payables; no bucket may be both in obligations and re-added as a separate liability.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Contracted rent in NAV | `contractedLeaseRentCents` (`:1146`) is inside the obligations sum feeding NAV (`:1208`, `:597`, `:679`, `:729`) `S` | guarded |
| Audit-only bucket | `leaseRentLiability` is an audit field excluded from the liabilities fold (`scoring.ts:109`) — adding it would double count — **finding F-2 (evidence note)** | note |
| Crop-share posting | Landlord share posts `rent` debit / `cash` credit (`lease-engine.ts:1134-1156`), so unpaid share stays visible through cash/obligations rather than being dropped `S` | guarded |

## Verdict

**HELD** on NAV truth. **One open Low evidence finding F-2**: the audit-bucket exclusion is easy to misread; document it explicitly.
