# 108 Verification (method, §1 inventory, symbol checks)

## Hard constraints obeyed

No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers.
Only read/glob/grep/`lat_locate` + writes under
`prompt_results/agent-readiness-v6/negotiated-sale-and-lease-marketer-farmer/`.
Runtime **not re-probed**. No source/tests/catalogs/prompts/`lat.md/` modified.

## §1 inventory

Full prompt + root `README.md` + `CHANGELOG.md` read. Direct `lat.md/*.md`
(non-test, excl. `.cache`): 57 files inventoried (agent-memory, api-barrels,
architecture, catalog, catalog-domains, catalog-loaders, cli-and-operations,
cli-commands, community-welfare, compliance-trade, core-primitives,
crop-operations, crops, design-decisions, engine-support,
enterprise-economics, environmental-systems, error-model, events-markets,
finance, finance-night, flowers, glossary, information-programs,
invariants, land-water, lat, livestock, livestock-systems,
machinery-labor, marketing-channels, nutrient-herd-detail, persistence,
persistence-formats, precision-agronomy, provenance-integrity, providers,
public-api, runner-internals, runner-scripts, scheduler, scoring,
scripts-and-tooling, season-workflows, simulation, spatial-internals,
spatial-realism, state-model, state-seams, testing, tool-catalog,
tool-domains, tool-plumbing, tools, validity, validity-evidence, weather).

Deep-read: `enterprise-economics#Options and negotiation`,
`tool-domains#Negotiation session redaction` (+ public sessions),
`land-water#Leases`, `marketing-channels#Direct channels` (sale-path
context), `finance`/`finance-night` (Night lifecycle slot, rent/NAV),
`tools`, `tool-plumbing`, `tool-catalog`.

Absent named map files (`agent-readiness.md`, `remediation-state.md`,
`code-quality-improvements.md`, `navigation.md`): confirmed by glob —
doc drift noted; present map used. Still-open F108-01 re-verified at
`negotiation.ts#submitNegotiationOffer`.

## Symbol / caller checks (grep + read, source-verified)

- `createNegotiationSession`/`submitNegotiationOffer`/
  `seededReservationPriceCents`/`negotiationRelationshipFactor`: defined in
  `engine/negotiation.ts`; live tool callers in `advanced-systems.ts`
  (open/offer) — relationship writers: open + reopen only. **F108-01.**
- `publicNegotiationSessions`: single projection in
  `advanced-systems-negotiation.ts`; callers = open/offer/status handlers.
  No reservation/fair/seed fields in returned shape (read in full).
- `expireNegotiationSessions`: caller `financial-lifecycle.ts:211` via
  `financialLifecyclesNight` (Night composer slot 1–2). Acts on open only.
  **F108-02** (settle handlers read in full: no expiry-date check).
- `negotiationAgreedPriceCents` derived from offers; settle callers =
  sale tool + lease tool + public projection. `note:'settled'` guard in both.
- `negotiatedSalePriceWithinBand` (0.5×–2×) at sale settle;
  `clampLeaseRentPerAcreCents` (Story County band) at lease settle — both
  vs *current* mark/band, agreed price from session.
- Registry: `negotiationToolEntries` is the domain-filtered view of
  `advancedSystemsToolEntries` (`advanced-systems.ts:2565`); lease tools in
  `leases.ts` (`settle_negotiated_lease`, `reopen_negotiation`).
  `settle_negotiated_sale` added via `schemaWithExtraArgs` (priceCents echo).
- Common chain: `TOOL_REGISTRY`/`availableToolsForState`/
  `providerVisibleTools`/`exportToolSchemas` (`registry.ts`),
  `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool` (dispatcher).
- NAV: sale cash via `sellSpotLot` ledger; lease rent via
  `contractedLeaseRentCents` obligations + `leaseRentNight` idempotent
  installments (`finance-night`).

## Claim labelling

All material claims **source-verified**. No runtime or committed-artifact
profitability claims relied upon; band arithmetic is source-derived.
