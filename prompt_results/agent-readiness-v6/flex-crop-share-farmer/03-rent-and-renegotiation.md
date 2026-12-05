# Stage 3 — Rent and renegotiation (80)

| Dimension | Evidence (source-verified) |
|---|---|
| Tool/schema | `request_rent_renegotiation` (`land-auctions.ts:579-684`, REQUIRED leaseId), `decide_rent_renegotiation` (`:685-767`) |
| Registration | orders 108/108.5, one each |
| Handler | request: `renegotiateLeaseRent` prices vs commodity cycle + landlord score (`lease-engine.ts:909-982`: floor 0.9×fair ⇒ `BELOW_FLOOR` refuse; >1.1×fair ⇒ accepted clamped `ABOVE_FAIR`); records **pending** request with 14-day deadline (`:650-660`, `rentRenegotiationDeadline:988-998`); no rent moves. Decide: `decideRentRenegotiationForState` (`lease-engine.ts:1607-1701`) re-prices at decision time, applies `withLeaseAnnualRent` to agreement + parcel sync (`:1674-1694`), standing +1/−2 |
| Mutation (rent) | installments day 1 & 215: `payableLeaseInstallmentCents` returns 0 for flex/crop_share and terminated (`lease-engine.ts:364-374`); `leaseRentNight` (`obligations-night.ts:332-418`) posts covered part rent/cash, late dock −4 standing once per lease+day, shortfall via `postUncoveredObligation` — **marker is `lease_rent:<id>:<year>` with no day** (`:297,407-413`) ⇒ second same-year shortfall dropped (High F-LEASE-2) |
| Night caller | `leaseRentNight` in finance composer (`finance-system.ts:182`); renewal repricing stage 4 |
| State/invariants | installments must sum to annual for fixed/grazing (`invariants.ts:1357-1370`) — `splitLeaseRent` handles odd cents (`lease-engine.ts:238-252`) ✔ |
| Observation | `get_lease_status` upcomingRent; renegotiation pending record returned with `enablingTool: decide_rent_renegotiation` |
| Ledger/NAV | covered rent expense + cash; shortfall expense→payable (once/year bug); NAV lease liability excludes already-payable amounts via obligations (`scoring.ts:1245-1269,1284`) |
| File:symbol | `engine/lease-engine.ts#renegotiateLeaseRent`, `#decideRentRenegotiationForState`; `engine/finance/obligations-night.ts#leaseRentNight` |
| Verdict | Rent: functional except F-LEASE-2. Renegotiation: **deadline dead** — `expireRentRenegotiationsForState` (`lease-engine.ts:1567-1581`) has **no live caller** (grep-verified) and decide never checks `decisionDue*`; a "14-day" request is decidable months later, contradicting the tool description (Medium F-LEASE-4). Improvement compensation on renegotiation/termination is advisory-only (stage 4). |
