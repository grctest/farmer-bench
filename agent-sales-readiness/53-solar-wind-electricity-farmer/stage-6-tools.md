# Stage 6 — Tools

All diversified-enterprise tools are registered once, reachable in the interactive phases, and covered by generated closed schemas that expose their real handler arguments for conversion. There is no caller-supplied price field anywhere on the energy path — the engine's own constants and quotes are necessarily used — so the brief's caller-price-rejection check passes. The remaining tool-layer defect is that settlement's `seed` argument steers the quote yet is omitted from the provider-facing schema.

## What works

- `diversificationToolEntries` (`src/farmbench/tools/registry/diversification.ts:30-416`) is imported and spread into the canonical registry (`src/farmbench/tools/registry.ts:28,168`). Tools: `offer_agritourism` (`:34`), `convert_field_to_energy` (`:72`), `settle_energy_contracts` (`:107`), `build_digester` (`:147`), `settle_biogas_revenue` (`:172`), `apply_digestate` (`:196`), `get_enterprise_status` (`:226`, phase `*`), `retire_enterprise` (`:272`). Mutation tools declare `phase:'M/A/E'`, consistent with the phase lock (`simulation.md`). [[lat.md/tool-catalog]] [[lat.md/tool-domains#Registry groups]]
- Dispatcher probe confirmed reachability: `convert_field_to_energy` reached its handler and returned the engine's `INSUFFICIENT_FUNDS` (a real engine result, not `NOT_FOUND`/`UNKNOWN_TOOL`); `settle_energy_contracts` returned `NO_ENERGY_SITES` and `get_enterprise_status`/`get_profit_levers` returned `OK`.
- **Caller-price rejection: satisfied by absence.** Neither conversion nor settlement accepts a price, premium, haircut or grade argument (`diversification.ts:78-101,113-141`; engine `diversified-enterprises.ts:390-395,544-548`). All value comes from engine constants — `ENERGY_ECONOMICS` (`:72-80`), `ENERGY_REVENUE_CENTS_PER_KWH = 8`, `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` (`:94-95`) — and the ledger postings use those computed values (`:598-610`). A caller cannot name a price to override them.
- Generated schema exposure is mostly healthy: `input-schema-fallbacks.json` records `convert_field_to_energy → ['action','fieldId','field_id','technology']`, and `field_id`/`fieldId` are also merged from `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:264-268,389-396`). `markets` is in `DRY_RUN_DOMAINS` (`registry.ts:191-202`), so these tools get a `dry_run` preview property (`:244`). [[lat.md/tool-domains#Schema fallbacks]]

## What is broken or missing for an AI agent

- **Hidden `seed` argument (F-02).** The settlement handler reads a `seed` arg (`diversification.ts:114`) that the agent's closed schema does not contain: the JSON entry is `['action']`, `seed` is not in `COMMON_TOOL_ARG_KEYS`/`V3_HANDLER_ARG_KEYS` (`input-schema-fallbacks.ts:164-386`), and `fallbackInputSchema` sets `additionalProperties:false` (`registry.ts:241`). Dispatch validation still accepts `seed` because `VALIDATION_ARG_KEYS` merges the broad `ALL_TOOL_ARG_KEYS` (`registry.ts:295-303`, which includes `seed`). Net effect: the provider-facing agent cannot align settlement with its run seed, while a lower-level caller can silently steer it. This is the closest thing to a caller-controlled quote on this path.
- **The rejection data for `INSUFFICIENT_FUNDS` carries no enabling tool** (`diversification.ts:96-100`), so a tool-driven agent has no advertised recovery action for the stage-3 blocker. [[lat.md/tool-domains#Result codes]]
- No work-order binding applies to energy actions — they are direct synchronous mutations — so an agent cannot queue conversion/settlement through the scheduler or observe a work-order status for them.

## How to fix

- Remove the caller `seed` argument and source the seed from the run context inside `settle_energy_contracts`; if it must remain, add `seed` to both the per-tool fallback entry and `COMMON_TOOL_ARG_KEYS` so it is honestly exposed, and document that it must equal the run seed.
- Add `enablingTool`/shortfall data to the `INSUFFICIENT_FUNDS` result at `diversification.ts:96-100`, and add a tool-availability probe asserting energy tools appear in `toolsForPhase('morning')`.
- Keep price fields permanently out of these handlers; add a regression test attempting `priceCents`/`revenueCents` arguments and asserting they do not change the posted amount.

## Evidence

Source-verified: `diversification.ts:30-416`; `registry.ts:28,168,191-202,234-247,295-303`; `input-schema-fallbacks.ts:164-386,389-396`; `input-schema-fallbacks.json` tool entries; `diversified-enterprises.ts:72-95,390-395,544-548,598-610`. Seed-1 dispatcher probe: tool reachability and engine result codes confirmed; hidden `seed` accepted at dispatch but absent from the provider schema. Wiki: [[lat.md/tool-catalog]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/tool-domains#Result codes]].
