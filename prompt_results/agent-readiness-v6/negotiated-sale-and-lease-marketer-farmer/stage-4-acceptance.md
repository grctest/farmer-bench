# Stage 4 - Acceptance

Goal: an agreed price settles the crop sale once; a negotiated rent binds the lease with notices and a unique id.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | negotiated sale through the spot/contract path; lease through `create_lease` |
| Reachable | **partial** - sale yes, lease no | a lease session cannot be opened (NEG-01) | source-verified |
| Executed | pass for the sale | agreed price is read by the sale path; `negotiatedSalePriceWithinBand` accepts only 0.5x-2x the engine mark | committed-artifact |
| Effective | pass for the sale | settlement posts once; caller price cannot exceed the band | committed-artifact |
| Observable / recoverable | pass | agreed price in the session | committed-artifact |
| Settled / durable | pass for the sale | one posting; lease binding untested | partial |

## Trace

- Owner symbols: `src/farmbench/engine/negotiation.ts#negotiationAgreedPriceCents`, `#negotiatedSalePriceWithinBand`; `src/farmbench/tools/registry/leases.ts#leasesToolEntries`.

## Findings

- **NEG-01 (High)** the lease half of acceptance is unreachable (see stage 1).
