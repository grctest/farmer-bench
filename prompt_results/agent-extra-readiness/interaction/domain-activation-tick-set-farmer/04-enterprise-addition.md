# Stage 4 — Enterprise addition

A concrete purchase must grow `activeDomains` from real state presence.

## Intent (docs)

`lat.md/catalog-domains.md`: enterprise activations draw from the domain catalog.

## Source-verified

- `tools/livestock/livestock.ts:99` (`buy_livestock`) appends a herd; `tools/livestock/apiary.ts:45` (`manage_bees action=establish`) appends colonies; `tools/registry/machinery.ts:876` (`buy_machine`) appends a machine. Each is a registered tool invoking a real state mutation, not a config toggle. **[source-verified]**
- `activeDomains(state):13-33` reads exactly those seams, so the next observation reflects the new domain without hand-editing state. **[source-verified]**

## Verdict

**Works.** Activation is state-derived and observable. No finding on this stage; the archived `probes/` run corroborates tool registration but is not used as evidence here.
