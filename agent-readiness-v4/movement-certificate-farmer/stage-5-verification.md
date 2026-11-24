# Stage 5 — Verification (v4)

**Intended behavior (lat.md).** Movement records should be sampled by chain audits and checks, with evidence carrying the certificate id (`lat.md/compliance-trade.md#Chain audit and verification`).

**Works now.** `movementFollowup` records chain-audit evidence with the certificate id (`src/farmbench/tools/livestock/registry-livestock-followups.ts#movementFollowup`, near `:263-273`), and `get_chain_audit` returns the livestock-herd rows. `get_livestock_movements` pages over the bounded history; both read tools are provider-visible (source-verified, paging probe not re-run in v4).

**Broken / missing.** No alert in `buildObservation` points an agent at the movement log or at a missing certificate (MVC-6), so verification is reachable only if the agent knows the read tools. Natural Night outbreaks still cannot create a reportable standstill for the mover to document (`HERD_PATHOGENS` disjoint from `REPORTABLE_PATHOGENS`, MVC-7).

**Exact fixes.** Add a standstill/audit alert naming `get_livestock_movements` and `get_chain_audit`; map at least one natural pathogen to a notifiable class.
