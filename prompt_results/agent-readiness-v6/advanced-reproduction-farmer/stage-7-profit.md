# Stage 7 - Profit

How do assisted, failed, repeated and omitted protocols compare through conceptions, births, productive head, fees, cash and NAV within 365 days?

Evidence class: **source-verified unit economics only**. **No 365-day run was executed**; no seed, NAV or profitability claim is made. Economic viability: **not established**.

## Source-verified unit economics

| Path | Fee (cents) | Days to AI | Efficacy | Reachable? | Other effects | Exact symbol |
| --- | --- | --- | --- | --- | --- | --- |
| co_synch | 38,000 | 7 | 1.1 | yes | bred -> gestation -> calf | `src/farmbench/engine/advanced-reproduction.ts#SYNC_PROTOCOLS` |
| ovsynch | 32,000 | 10 | 1.05 | yes | same | same |
| presynch | 26,000 | 14 | 1.0 | yes | same | same |
| Embryo transfer | 250,000 | same day | 0.5 | yes (no readiness gate) | donor genetics stamped | `#EMBRYO_TRANSFER_COST_CENTS`, `#EMBRYO_TRANSFER_SUCCESS` |
| Failed protocol | fee lost | - | - | yes | herd stays open; re-book allowed until the 8-record cap | `#advanceReproductionNight` |
| Omitted | 0 | - | - | - | no conception | - |

## Assessment

- A successful protocol costs 26,000-38,000 cents plus one breeding cycle; a failed protocol costs the same and buys nothing; a transfer costs 250,000 cents for a 0.5 chance - roughly 6-10x a protocol fee for a comparable or lower conception chance. The transfer is economically dominated unless the donor's EPDs are worth a large premium, and the EPD premium enters only through the calf's genetics stamp.
- **F1** means the semen SKU and sire never vary, so higher-priced semen cannot improve conception; the only live levers are protocol choice and weather on the AI day.
- **F2** caps a herd at 8 lifetime protocols, so a long 365-day season can exhaust the repeat-breeder path.
- **F4** lets transfers grow without bound (each 250,000 cents), a cash sink with no record cap.

No profitability conclusion can be drawn from source alone. A fixed-seed 365-day `realism_v1` run with `individual` livestock detail would be required.
