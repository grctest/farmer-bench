# 105 Stage 1 — Activation

Question: do three domains activate from opening state and each contribute its own tick set without starving the others?

| Gate | Evidence (source-verified) | Verdict |
|---|---|---|
| Exposed | Tools gated by `availableToolsForState` phase+domain (`registry.ts:745-764`): `tool.available(state)`, `tool.prerequisite` vs `hasDomain`, LIVESTOCK_ONLY_TOOLS set (:732-742) | Pass |
| Reachable | `activeDomains` (`engine/active-domains.ts:11-35`): farm always; livestock iff herds>0; apiary+bees iff colonies>0; machinery iff machines>0; storage iff structures>0; manure/aquaculture by seam. Dairy→livestock, greenhouse→storage (structures), apiary→apiary/bees activate independently as each enterprise is bought/built | Pass |
| Executed | Tick systems are registered independently of domain (scheduler, livestock, apiary, labor, machinery…); absent seams are neutral-guarded (lat livestock-systems intro: helpers guard optional seams). Labor Night passes run on owner-only farms too (`labor-system.ts`, lat machinery-labor#Labor) | Pass |
| Effective | `domainCapabilityMap`/`assertDomainCapabilities` (`active-domains.ts:49-118`) distinguish absent-by-design from misconfigured enabled domains | Pass |
| Observable | `get_action_capacity` + domain-gated tool lists disclose what is active; no hidden activation flag found | Pass |
| Settled/durable | Activation is derived from persisted collections (herds/colonies/structures), so it survives ticks/year boundary without a stored flag to drift | Pass |
| Repeatable | Retiring one enterprise (e.g. `retire_enterprise`, `diversification.ts:642+`) removes its collection; other domains remain active | Pass (runtime not probed) |

Note: there is no 'greenhouse' or 'dairy' domain string — greenhouse tools key off structures/storage and dairy off livestock. That is functional for this trio but means stage-1 "three domains" is really livestock+storage+apiary/bees.

**Stage verdict: Fully functional (source-verified). Runtime not re-probed.**
