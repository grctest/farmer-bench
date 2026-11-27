# Stage 2 — Offer gate

The agent needs to list an offer and have settlement bind only to that published offer, with the engine/published quote authoritative. **A matching offer is enforced, but the gate is optional: when no offer exists the handler falls back to caller-supplied rate and units.**

## What works

- `post_custom_offer` (`src/farmbench/tools/registry/finance.ts:1572-1620`) validates `offerId`, `rateCents` and `units` as positive safe integers (`:1583-1595`), stores a keyed `custom_offer:<id>:<rate>:<units>:<licence>` in `programsState.applications` (`:1596-1601`), rejects duplicates (`:1598-1600`) and can grant `custom_work_licence` in the same call (`:1602-1607`).
- With offers posted, `record_ancillary_income` requires an `offerId` and returns `NO_OFFER` when it is missing or unmatched (`finance.ts:1668-1704`), parses the published rate/units (`:1678-1693`) and enforces `licenceRequired` (`:1705-1717`).
- The published rate/units are then authoritative at `:1719-1724` (`listedOffer?.rateCents ?? ...`), and the handler only checks positivity (`:1725-1733`). Caller `rateCents`/`units` are ignored once an offer matches. [[lat.md/marketing-channels]]

## What is broken or missing for an AI agent

- **F-01 — no offer means the caller sets the price.** When `listedOffers.length === 0`, `listedOffer` stays `null` and `:1719-1724` falls back to `numberArg(input,'rateCents',0)` and `numberArg(input,'units',0)`. The only guard is positivity; there is no unconditional `NO_OFFER`. The source comment at `:1657-1659` claims "otherwise NO_OFFER", which contradicts the code.
- **F-01 — the committed artifact depends on this seam.** `src/farmbench/runner/scripted.ts:1198-1206` calls `record_ancillary_income` with `rateCents: 10_000, units: 1, ownerHours: 1` and posts no offer; the `custom_hire` baseline scenario records +6,000 cash from that call. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **F-07 — schemas advertise the price knobs globally.** `record_ancillary_income` appears in `input-schema-fallbacks.json` with `rateCents`, `units` and `offerId` as independent optional keys, and no `required` alternatives in `docs/reference/tools/finance-32.json`, so a provider-driven agent is actively invited to self-price. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]

## How to fix

1. Delete the `?? numberArg(...)` fallback at `finance.ts:1719-1724` and return `NO_OFFER` unconditionally when `listedOffer === null` for custom work (wage-only calls remain exempt via `wageOnly`).
2. Post an offer in the scripted `custom_hire` driver before settlement so the reference year is unchanged, and assert in a dispatcher regression test that a no-offer call with a large caller price leaves cash untouched.
3. Hand-write a narrow input schema with `offerId` required for custom work and reject `rateCents`/`units` as unknown.

## Evidence

Source-verified: `finance.ts:1572-1620,1660-1733`; `scripted.ts:1198-1206`; `docs/reference/scripted-year-baseline.json` `mechanicScenarios[custom_hire]`; `input-schema-fallbacks.json` entry for `record_ancillary_income`; `docs/reference/tools/finance-32.json`. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]] No fixed-seed probe result is available (F-10).
