# Stage 1 - Activation

Goal: three domains activate from opening state and each contributes its own tick set without starving the others.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `activeDomains`/`hasDomain` drive availability; each enterprise has its own tool groups | committed-artifact |
| Reachable | pass | livestock on a non-empty herd, apiary on colonies, storage on structures; farm always active | committed-artifact |
| Executed | pass | one system set is built for every run; domain-conditional systems no-op when their seam is absent | committed-artifact |
| Effective | pass | `assertDomainCapabilities` fails if a dependent system runs without its domain | committed-artifact |
| Observable / recoverable | pass | `domainCapabilityMap` reports enabled and present | committed-artifact |
| Settled / durable | pass | absent seams are canonically omitted, keeping hashes stable | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/active-domains.ts#hasDomain`, `#activeDomains`, `#domainCapabilityMap`, `#assertDomainCapabilities`.
- Night caller: each domain's system in `CANONICAL_SYSTEM_ORDER`.

## Findings

None.
