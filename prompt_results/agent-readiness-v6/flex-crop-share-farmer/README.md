# FarmBench audit — the flex and crop-share lease farmer (prompt 80)

Overall verdict: **Partially functional** (source-only; runtime NOT re-probed)
Technical support: Partial — fixed-rent installments, notice/renewal, crop-share/flex scheduling and Night settlement are wired, but duplicate leaseIds can brick the run at the next invariant sweep, the second same-year rent shortfall is silently dropped, flex/crop-share previews do not bind Night postings, and renegotiation deadlines are never enforced.
Economic viability: **Not verifiable** (no probe; and structurally one-sided — flex rent floors at base rent, crop-share ignores input costs and hard-codes 50%).

Evidence class: **source-verified** unless labelled. No bash/tests/lint/typecheck/lat/providers run. Seed/ruleset/opening/horizon: source-only audit, horizon 365 days, single ruleset (`README.md:13`).

## Index
Stages 1–7: `01-orientation.md`, `02-terms-and-acquisition.md`, `03-rent-and-renegotiation.md`, `04-notices-and-renewal.md`, `05-crop-share-and-flex-settlement.md`, `06-pasture-terms.md`, `07-profit-and-repeatability.md`; plus `findings-and-fixes.md`, `verification.md`.

## Top findings
1. **Critical F-LEASE-1 (prompt F2 id reuse):** caller-supplied `leaseId` is never duplicate-checked in `create_lease`, `lease_pasture` or `settle_negotiated_lease`; the tool returns OK and the next invariant sweep throws on `assertUnique(leaseId)` (`invariants.ts:1311-1314`) — a bricked run from one agent mistake.
2. **High F-LEASE-2 (prompt F4 shortfall):** uncovered-rent marker is per lease+**year** (no installment day), so a day-215 shortfall after a day-1 shortfall is never booked as payable/expense (`obligations-night.ts:297,406-414`).
3. **Medium F-LEASE-3 (prompt F1):** notice keys now carry `yearIndex` on write (`leases.ts:1750`) but both readers ignore the year segment (`lease-engine.ts:1339-1345`, `leases.ts:1697-1710`) and entries are never cleaned — stale notices misreport timeliness and bind re-created leases with a reused id.
4. **Medium:** renegotiation expiry has no live caller and `decide` ignores the deadline; flex preview ≠ Night posting (cycle/revenue recomputed, scheduled `amountCents` = base rent, not the bonus landlordCents).
