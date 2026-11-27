# `Skid loader blade` (`skid_loader_blade`) — FarmBench individual-entity audit

Standalone execution of `plan-prompt/equipment-40-skid-loader-blade.md`. This folder is the only output target. No source, test, catalog, config, or `lat.md/` file was modified; sibling entity folders were not touched.

## Persona / evidence framing

- **Fixed seed:** `7` (source-derived arithmetic anchor only; no runtime result).
- **Ruleset:** `standard` (default); `realism_v1`-only seams are called out where relevant.
- **Opening scenario:** canonical standard opening; the attachment is **not** in `starting_fleet` (`catalog/data/equipment.json:966-1028`), so it must be bought or leased through `buy_machine` / `lease_machine`.
- **Horizon:** one 365-day crop year / 1460 phase ticks; year 2 considered for repeatability.
- **Runtime:** **not re-probed.** No dispatcher probe, `bun test`, full check chain, or live provider was run. No runtime success is claimed. Evidence labels are `source-verified`, `committed-artifact`, `runtime-probed`, `historical`.

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — identity, catalog load, new/used/lease acquisition, configure/switch, construct settlement, wear/service/repair/lay-up, observation, resale/NAV and invariants are source-wired and distinct at the machine-record level. Blocked from full by SLBLADE-001 (no fuel debit for this entity), SLBLADE-002 (caller-controlled construct gain), SLBLADE-003 (no entity-exclusive work gate) and SLBLADE-006 (cold-start refusal unreachable). |
| Economic viability | **Not verifiable** from this source-only audit. No fixed-seed dispatcher season was executed; source-derived buy/sell arithmetic (stage 10) and generic reference profitability do not establish this entity's profitability. |

Ranked findings: **0 Critical, 2 High, 4 Medium, 1 Low** (7 total, `SLBLADE-001`–`SLBLADE-007`). No source-verified harness crash, state corruption or money mint.

## Distinctness result

`skid_loader_blade` is a **distinct catalog machine** (`catalog/data/equipment.json:466-491`), not a configuration label on `skid_loader`: it has its own `equipmentId`, prices and full-condition value basis, and a bought/leased unit is a separate `state.machinery.machines` record with its own NAV and sale. However, the engine has **no entity-specific code path** for it: acquisition, construct binding, wear, resale and settlement are generic over any catalog machine, and no construct job requires this particular attachment (SLBLADE-003). The three attachments are distinct in catalog/asset identity but interchangeable in work execution.

## Stage documents

| # | File | Technical verdict |
|---|---|---|
| 1 | `stage-01-identity-catalog.md` | Fully functional. All evidence `source-verified`; runtime `not re-probed`. Seed 7 / `standard` / canonical opening / 365-day horizon. |
| 2 | `stage-02-acquisition-distinctness.md` | Partially functional (new/used/lease work and the entity is not a free label; lease id caveat SLBLADE-005). All evidence `source-verified`; runtime `not re-probed`. |
| 3 | `stage-03-configuration-mount.md` | Partially functional. The generic switch model and power/capability checks work; no construct job requires this specific attachment (SLBLADE-003) and the yard configure path can skip the capability refusal (SLBLADE-004). Evidence `source-verified`; runtime `not re-probed`. |
| 4 | `stage-04-construction-work.md` | Partially functional. A completed `construct` work order really changes structure condition/resale and is consumed by `repair_structure`; the gain is caller-controlled (SLBLADE-002) and the job is not entity-exclusive (SLBLADE-003). Evidence `source-verified`; runtime `not re-probed`. |
| 5 | `stage-05-field-conditions-wear.md` | Partially functional. Mud/frost/forced-site wear and grounding are live for the attachment; the advertised 5 L/h / 70 L fuel debit does not exist for this entity (SLBLADE-001). Evidence `source-verified`; runtime `not re-probed`. |
| 6 | `stage-06-service-repair-layup.md` | Fully functional (generic machinery seams operate on the attachment's own condition/hours). Evidence `source-verified`; runtime `not re-probed`. |
| 7 | `stage-07-observation-alerts.md` | Fully functional for disclosed machine state and enabling tools; the cold-start readout is neutral for this entity (SLBLADE-006). Evidence `source-verified`; runtime `not re-probed`. |
| 8 | `stage-08-resale-nav.md` | Fully functional. The attachment is a separate machine record with its own basis, sale settles once, all settling sale outlets enforce the lien gate, and NAV sums it separately from the loader. Evidence `source-verified`; runtime `not re-probed`. |
| 9 | `stage-09-failure-modes-recovery.md` | Partially functional. Missing machine, grounded unit, breakdown, lien-blocked sale and in-use sale are specific and recoverable; empty-tank and cold-start refusals are unreachable for this entity (SLBLADE-001, SLBLADE-006). Evidence `source-verified`; runtime `not re-probed`. |
| 10 | `stage-10-profit-invariants-repeatability.md` | Partially functional / economic results **not verifiable** from a source-only audit. Generic machinery invariants and scoring persist across ticks and a second cycle is structurally possible; no fixed-seed dispatcher season was executed, and the source-derived buy/sell arithmetic shows a steep haircut. Evidence `source-verified` for mechanics, `not re-probed` for runtime. |

## Cross-cutting

- `findings-and-fixes.md` — 7 ranked findings, each with exact file/symbol fix and positive/negative regression scenarios.
- `verification.md` — contract coverage, evidence-label ledger, grep-verified symbols/tools, explicit exclusions, scope guardrails.
