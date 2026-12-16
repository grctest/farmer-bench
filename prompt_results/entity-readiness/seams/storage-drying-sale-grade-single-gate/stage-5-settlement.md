# Stage 5: Settlement

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | Elevator settlement and specialty settlement tools | `src/farmbench/tools/registry/logistics.ts`; `markets-specialty.ts:811` |
| Reachable | Load/lot and destination capacity | `lat.md/marketing-channels.md#Elevator and freight` |
| Executed | `buildSettlementTicket` prices a load from persisted grade/moisture | `src/farmbench/engine/elevator.ts#buildSettlementTicket` |
| Effective | Grade discounts are rate-based; failed lots fall back through `contaminationDowngrade` | `src/farmbench/engine/market-sale-paths.ts#gradeDiscountFromPriceCents`; `specialty-contracts.ts` |
| Observable | `ScaleTicket` and settlement lines returned | `src/farmbench/engine/elevator.ts#ScaleTicket` |
| Settled | Receipt replay key `elevatorSettlementTicketId` refuses a retry | `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` |
| Repeatable | One row per payment | same |

## Trace and notes

- Elevator settlement is once-only and prices the persisted grade and moisture, so NAV and cash agree for that outlet.
- **F-02 (Medium):** the on-farm drying fee credit is applied at the elevator outlet only; other outlets that accept the same dried lot do not credit it, so the same lot price depends on the outlet. The prompt's F2.
- **F-01 (High, shared):** the specialty outlet settles without the shared grade/hold gate, so its ticket can exceed the value the shared gate would allow.
- NAV counts the lot once through the inventory bucket; a sale removes the lot and posts cash once.

Findings: F-01, F-02.
