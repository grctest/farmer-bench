# Findings and fixes - landlord Hansen

Counts: **Critical 0, High 1, Medium 1, Low 1** (3 total).
Evidence: source-verified. No runtime probe was performed.

---

## LH-H1 - The tenant both requests and decides a rent renegotiation, repeating for rent cuts and standing

- **Severity:** High (economically exploitable; the counterparty's decision is simulated by the beneficiary)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/tools/registry/land-auctions.ts:683-788`
  (`request_rent_renegotiation`) and `:789-900` (`decide_rent_renegotiation`);
  `src/farmbench/engine/lease-engine.ts:1904-1995`
  (`decideRentRenegotiationForState` is called only from that tool, `:826`);
  accept path applies the new rent and `+1` standing at `:1960-1990`;
  `src/farmbench/engine/lease-engine.ts:995-1080` (`renegotiateLeaseRent`:
  fair rent scales with the commodity cycle, floor 90% / ceiling 110%).
- **Why it matters:** there is no NPC or Night path that answers the request -
  the same agent that asks also decides. Each accepted request grants +1
  landlord standing (400 c NAV per point, `engine/scoring.ts:437,691-695`) and
  applies a new rent. When the commodity cycle index is below 1, the new fair
  rent is below the current rent, so repeating request/accept compounds the
  reduction while standing climbs to 100. The landlord never refuses on its
  own.
- **Exact fix:** make the lessor's answer engine-owned - e.g. a Night pass
  calls `decideRentRenegotiationForState` from the landlord score and cycle, and
  the agent-facing tool only files requests; or cap accepted renegotiations to
  one per lease per crop year and remove the +1 standing for an accepted
  request. Never let the requester invoke the decision.
- **Positive regression:** a request at a low cycle is answered by the engine (accept) and rent is lowered once; a second request in the same year is refused with a specific code.
- **Negative regression:** a request at a high cycle is refused by the engine and standing drops 2; the tenant's decide call cannot override it.

---

## LH-M1 - NAV and generic reads resolve only the first active lease's lessor

- **Severity:** Medium (latent multi-lessor mispricing)
- **Evidence:** source-verified
- **Exact location:** `src/farmbench/engine/reputation.ts:173-190`
  (`landlordReputationKey` without a lease id returns the first active
  agreement's `landlordId`, else the generic `landlord`).
- **Why it matters:** with more than one active lease from different lessors,
  every lease-less read (NAV at `engine/scoring.ts:691`, `get_reputation('landlord')`)
  prices all leases at one lessor's standing while each lease writer uses its own
  lessor key. Today the catalog has one lessor, so the bug is latent.
- **Exact fix:** sum/weight per-lease landlord standing for NAV and return a
  per-lease breakdown from `get_reputation`, instead of taking the first
  agreement.
- **Positive regression:** two leases from two lessors price each standing separately in NAV.
- **Negative regression:** one lease still yields the same NAV bucket as today.

---

## LH-L1 - Requested rent is silently replaced by the engine offer

- **Severity:** Low
- **Evidence:** source-verified
- **Exact location:** `src/farmbench/tools/registry/land-auctions.ts:700-760`
  (`proposedRentCents`/`requestedAnnualRentCents` are read, passed to
  `renegotiateLeaseRent`, then the persisted request stores
  `offer.requestedAnnualRentCents`; no `ignoredArgs`).
- **Why it matters:** a caller asking for a specific rent can get a different
  persisted number with no disclosure, so the recorded request is not what was
  asked.
- **Exact fix:** either persist the caller's value and let the offer carry the
  acceptance band, or report the repriced value in `ignoredArgs`/`repricedArgs`.
- **Positive regression:** the request echoes both the asked and the engine-priced rent.
- **Negative regression:** an omitted rent still defaults to the fair rent.
