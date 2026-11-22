# Stage 6 — Sale interplay

**Intended behavior.** `lat.md/livestock-systems#Movement, processing, and reportables` says `send_to_processing` applies the same withdrawal and quarantine sale gates as `sell_product`; `lat.md/livestock-systems#Disease and health` names `herdQuarantined` and `saleGateForHerd` as the disease/withdrawal gates; `lat.md/livestock#Apiary`/`lat.md/compliance-trade#Food safety` add withdrawal and residue gates. A compliant mover expects a standstill to block every sale exit and a clean certificate to let them all through.

**What works now.**

- Quarantine blocks the two advertised sale paths. After seed-1 `report_disease pathogen=high_path_ai`: `send_to_processing species=sheep headCount=2` returned `QUARANTINE_BLOCK` with the pathogen (`src/farmbench/tools/registry/markets.ts:1398`); `manage_livestock action=movement` returned `STANDSTILL_BLOCK` (`livestock-movements.ts#issueMovementCertificate:140`). `sell_product` checks `herdQuarantined` over matching-species herds before settlement (`src/farmbench/tools/livestock/registry-livestock-sales.ts:362`), and `process_livestock` checks it at `src/farmbench/tools/registry/animal-care.ts:835`.
- Withdrawal composes correctly with the sale gate. `saleGateForHerd` (withdrawal/cohort-mixed) at `src/farmbench/engine/livestock-cohorts.ts:1165-1283` is called by `send_to_processing` (`markets.ts:1426`), `cull_livestock` (`animal-care.ts:627`), `process_livestock` (`animal-care.ts:826`) and `sellLivestock` (`registry-livestock.ts:1293`); `checkLivestockSaleAllowed` provides the longest outstanding course.
- The primary `sellLivestock` path is fully gated: arrival (`:1250`), quarantine (`:1265`), withdrawal (`:1272`) and cohort sale gate (`:1293`). This is the one path that implements the intended stack.
- Cash really moves when a sale is allowed: seed-1 `cull_livestock headCount=2` on H-002 paid 49,292 cents and reduced head 20 -> 18; the under-standstill cull on H-001 paid 254 cents and reduced 60 -> 42.

**What is broken or missing now.**

- **`cull_livestock` is a hole in both gates.** Its handler (`src/farmbench/tools/registry/animal-care.ts:627-635`) calls only `saleGateForHerd`. Seed-1 sold 2 head from a `high_path_ai`-quarantined H-001 and 2 head from a day-0 arrival H-002. There is no `herdQuarantined`, no `arrivalStandstill` and no `checkLivestockSaleAllowed` call in that handler. Because culls settle at the published cull value, a "never blocked" buyer can route every exit through this one path (MVC-2).
- **Arrival standstill is bypassed by three of four exits.** `send_to_processing` (`markets.ts:1398-1426`), `sell_product` (`registry-livestock-sales.ts:362-390`) and `process_livestock` (`animal-care.ts:835-842`) all check quarantine/withdrawal but never call `arrivalStandstill`; only `sellLivestock` does (MVC-2).
- `saleGateForHerd` is withdrawal-only — its return union is `OK | WITHDRAWAL_BLOCKED | WITHDRAWAL_ACTIVE | COHORT_MIXED_WITHDRAWAL` (`livestock-cohorts.ts:1175-1182`) and it never reads `herd.disease`. Any new sale path that calls only this helper silently ignores quarantine and arrival, which is exactly the cull failure mode.
- **Certificate is irrelevant at sale.** No sale path reads `certificateId` (verified across the tool/engine tree; Stage 3, MVC-1). A buyer's certificate never changes whether a sale is allowed or what it pays, so the mover's paperwork does not "unblock" the commercial path.
- `sell_product product='sheep'` returned `UNKNOWN_ID` in the seed-1 probe with a naive product id; the tool's accepted livestock product aliases are normalized in `sellLivestockProduct` (`registry-livestock-sales.ts`), but the alias list is not advertised in the tool description, adding reachability friction to the certificate-to-sale story.
- The `unreported` avian evasion (`livestock-movements.ts:143-178`) lets an infected flock exit under its own standstill with only a notice (MVC-8), so even the movement gate that does exist is not universal.

**Exact fixes.**

1. Introduce one authoritative gate in `src/farmbench/engine/livestock-cohorts.ts` (or a new `livestock-sale-gate.ts`) that extends `saleGateForHerd`'s return with `QUARANTINE_BLOCK` and `STANDSTILL_BLOCK` derived from `herdQuarantined(herd)` and `arrivalStandstill(herd.movements, ordinal)`. Replace the ad-hoc checks in `markets.ts:1398`, `registry-livestock-sales.ts:362`, `animal-care.ts:627`, `animal-care.ts:835` and `registry-livestock.ts:1250` with calls to it.
2. Add a certificate requirement (`CERTIFICATE_REQUIRED`) to the same gate and read the newest valid `certificateId` from `herd.movements`, so issuing paperwork is a precondition of every sale (MVC-1).
3. Enumerate the accepted livestock product ids in the `sell_product`/`send_to_processing` descriptions and add them to the prompt cheat sheet, so an agent can route a documented sale without trial and error.
4. Add regression tests asserting that `cull_livestock`, `send_to_processing`, `sell_product` and `process_livestock` all return the same block codes as `sellLivestock` for a day-0 arrival and a quarantined herd.
