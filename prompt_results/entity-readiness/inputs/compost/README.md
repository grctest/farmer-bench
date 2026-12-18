# `compost` — FarmBench individual-entity readiness audit

Input under audit: `compost` (**Compost, 4,200¢/acre**). Prompt: `prompts/plan-prompt/input-04-compost.md`.

This is a **source-verified audit of the current codebase**. No tests, no full check chain, no live
model provider and **no fixed-seed dispatcher probe** were run (no operator authorization for a probe),
so runtime success is never claimed. Committed artifacts are treated as dated evidence, not proof of
today's behavior.

## Persona / configuration record

| Field | Value |
|---|---|
| Seed | `1` (fixed, declared — not re-probed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical `standard` opening |
| Horizon | 365 days (1 crop year, 4 phases/day) |
| Runtime probe | **not re-probed** — runtime behavior is not re-verified; all findings are static |
| Evidence classes used | `source-verified`, `committed-artifact`, `historical` (prior report), `runtime-probed` (none) |

## Overall verdict

**Partially functional.**

- **Technical support:** The core engine loop for compost is present and source-live — catalog-backed
  identity, a single ledger posting, a capped dated record, and real uptake (×1.04), water-holding
  (+0.08) and slow-release N (18 kg/ha over 365 days) effects consumed by agronomy and soil settlement.
  Two High defects prevent a full verdict: (1) the `OUT_OF_WINDOW` domain rejection is an unregistered
  result code that the dispatcher converts into a `HARNESS_ERROR` (poisoning the whole attempt), and
  (2) the provider-facing `inputSchema` for `apply_soil_amendment` drops `fieldId`/`field_id`, so a
  schema-driven provider cannot target a field. Record lifecycle and price-authority drift remain.
- **Economic viability:** **not established / not verifiable** under a source-only audit. No
  compost-vs-control lens exists and no fixed-seed 365-day run was executed; generic reference
  profitability is not entity profitability.

## Stage index (section 3)

Each stage has its own document with an evidence matrix and the complete trace.

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Identity and catalog | fully functional (Low price drift) | [stage-01-identity-catalog.md](stage-01-identity-catalog.md) |
| 2 | Purchase and inventory | fully functional (Low partial-fill note) | [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md) |
| 3 | Application mechanics | partially functional (High schema gap) | [stage-03-application-mechanics.md](stage-03-application-mechanics.md) |
| 4 | Best and worst use | partially functional (High code gap) | [stage-04-best-worst-use.md](stage-04-best-worst-use.md) |
| 5 | Enterprise interaction | fully functional | [stage-05-enterprise-interaction.md](stage-05-enterprise-interaction.md) |
| 6 | Observation and alerts | partially functional (window not disclosed) | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) |
| 7 | Failure modes and recovery | partially functional | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) |
| 8 | Profit, invariants, repeatability | partially functional / economics not verifiable | [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md) |

Also: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md) ·
[stages.md](stages.md) (legacy combined-index pointer).

## Entity anchors (source-verified)

- `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES.compost` — 4,200¢/ac, uptake 1.04,
  water +0.08, N 18 kg/ha, `persistenceDays: 365`.
- `src/farmbench/catalog/data/products/soil_amendment.json#compost` — `base_price 4200 / acre`,
  `supplier coop_standard`, provenance `estimate/low`.
- `src/farmbench/engine/soil-amendments.ts#applySoilAmendment`, `#amendmentDurationDays`,
  `#isActiveAmendment`, `#consumeAmendmentInventory`, `#amendmentAlerts`.
- Consumers: `src/farmbench/engine/agronomy.ts` (uptake ×water), `src/farmbench/engine/crop-nutrients.ts#amendmentNitrogenCreditPerTick`.
