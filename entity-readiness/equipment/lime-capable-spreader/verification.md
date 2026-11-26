# Verification — lime-capable spreader audit

## Contract coverage (prompt §1–4)

| Requirement | Status |
|---|---|
| Read full prompt `plan-prompt/equipment-24-lime-capable-spreader.md` | Done, all 95 lines |
| Read all non-test `lat.md/*.md` excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md` | Done; current map (`agent-readiness`, `remediation-state`, `code-quality-improvements`, `tool-catalog`, `tool-plumbing`, `tools`, `navigation`) used as the implementation map; `plans/` and `deferred/` not used for status |
| Adopt persona, fixed seed/ruleset/opening/horizon | Seed `1`, `standard`, canonical opening, 365-day / 1460-tick horizon; recorded in `README.md` — used for source arithmetic only |
| Source-first before prior audits | Done. All findings re-derived from current `src/`; prior `agent-readiness-v6/lime-ph-farmer` consulted only after source analysis, IDs preserved (`M-58-2`→`LCS-001`, `H-58-1`→`LCS-012`) |
| No `bun test`, full check chain, live provider, or dispatcher probe | Complied. Runtime marked **not re-probed**; no runtime success claimed |
| Every material claim labelled | `source-verified` / `committed-artifact` / `runtime-probed` / `historical`; no `runtime-probed` claims |
| Seven gates applied to every stage | Applied; unwired helpers/constants/notices not counted as loops (`MACHINE_SERVICE_DISTANCE_KM` standard gap, dead lease guard, dead un-lay path, 400 kg-as-weight-not-buffer, 12.2 m width with no live rate consumer) |
| Full registry→handler→engine→scheduler→observation→ledger/scoring→invariants trace per stage | Present in all 13 stage documents |
| Callers / rollback / duplicate registration / schema parity / caller economics / units-integers / ID uniqueness / phase-horizon / tick persistence checked | Checked and recorded in the "Callers / rollback …" line of each stage's trace |
| One verdict + separate technical/economic results | `README.md`: Overall Partially functional; Technical Partially functional; Economic Not verifiable |
| Ranked findings with exact file/symbol fix + positive/negative regression | `findings-and-fixes.md`: 0 Critical / 3 High / 10 Medium / 2 Low, each with fix and both regression scenarios |
| Deliverables only in `entity-readiness/equipment/lime-capable-spreader/` | Done. No source/test/catalog/config/`lat.md/` modification; no sibling folder touched |

## Evidence-label ledger

| Label | Used for |
|---|---|
| `source-verified` | All current-tree claims: catalog literals, registry assembly, schemas, handlers, engine math, scheduler/Night callers, observation, ledger/scoring, invariants, caller searches — every stage matrix row and trace item |
| `committed-artifact` | Published `docs/reference/scripted-year-baseline.json` profit figures and `README.md`/`lat.md/validity-evidence.md` claims about them (dated evidence, not proof today's source behaves identically) |
| `historical` | Prior lime-ph finding IDs (`M-58-2`, `H-58-1`) referenced for continuity only; never used to establish current status |
| `runtime-probed` | **None** — dispatcher probes were not authorized |

## Gate summary (all stages)

| Gate | Stages judged passing | Notable exceptions |
|---|---|---|
| Exposed | 1–12 | `LCS-004` (options omitted from buy/lease provider schema) |
| Reachable | 1–4, 6–10, 12 | `LCS-005` (late lead), `LCS-002` (activation capability), `LCS-008` (lay-up hitch gate) |
| Executed | 1–2, 4, 6–12 | `LCS-003` (acquisition compatibility), `LCS-001` (booking gate) |
| Effective | 4, 8, 10 | `LCS-006`, `LCS-007`, `LCS-011`, `LCS-015`, no 12.2 m rate consumer, no corrosive-lime hazard term |
| Observable + recoverable | 4, 8, 10, 12 | `LCS-008`, `LCS-013`, `LCS-014` |
| Settled + durable | 1, 2, 6, 8, 11, 12 | `LCS-006`, `LCS-007`, `LCS-009` |
| Repeatable + economical | not established | No fixed-seed run; economic verdict Not verifiable; `LCS-010`, `LCS-012` |

## Source symbols cited most (quick index)

- `catalog/equipment.ts#parseEquipmentCatalog:164`, `#EQUIPMENT_OPERATIONS:8`; `catalog/data/equipment.json:545-570`
- `tools/registry.ts#TOOL_REGISTRY:380`, `#providerVisibleTools:520`, `#availableToolsForState:498`, `#exportToolSchemas:586`, `#fallbackInputSchema:242`
- `runner/tool-validation.ts#validateToolArgs:39`; `tools/registry-types.ts#normalizeToolArgKeys:276`; `runner/dispatcher.ts#invokeToolCore:881,1155-1179,1387`
- `tools/registry/machinery.ts#machineryToolEntries:180`, `#buy_machine:315`, `#lease_machine:689`, `#sell_machine:517`
- `tools/registry/machinery-configure.ts#configureMachineToolEntry:19`; `tools/registry/machinery-repair.ts#repairToolEntries:29`; `tools/registry/machinery-auction.ts#auctionToolEntries:25`; `tools/registry/machinery-logistics.ts#calibrateToolEntry:41`, `#refuelToolEntry:182`, `#layUpToolEntry:705`
- `tools/registry-work-order-lime.ts#createLimeWorkOrder:20`; `tools/registry-work-order-activation.ts:80-189`; `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:60`
- `engine/equipment-acquisition.ts#buyMachine:17`, `#sellMachine:47`, `#leaseMachineCostCents:71`
- `engine/machinery.ts` (wear `:175`, hazard `:201`, rate `:214`, grounding `:401`, lead `:348`, configure check `:463`, repair quote `:585`, factory options `:678`, fuel `:912,971`, cold `:998,1011`, auction `:1195,1300`)
- `engine/machinery-system.ts#createMachinerySystem:144`, `#applyCalibrationConsequences:620`, `#applyMachineLayUp:990`, `#applyMachineColdExposure:1064`, `#runScheduledMaintenance:1139`
- `engine/crop-completion.ts:1416`; `engine/crop-operations.ts#applyLimeWorkOrder:305`; `engine/soil.ts#applyLime:672`, `#phQualityFactor:687`; `engine/soil-grading.ts#limeStaleStatus:237`
- `engine/scoring.ts#scoreFarmRun:461`; `engine/state/invariants.ts#assertStateInvariants`; `engine/tick.ts#CANONICAL_SYSTEM_ORDER:26`

## Explicitly not run

- `bun test`, `bun run check`, `lat check` as an audit action, any `farmbench run`/`scripted`/`season` driver, CLI smoke, or any provider/model call.
- Any dispatcher probe (authorized probes were not granted), including a minimal fixed-seed `createRun`→`createSession`→`invokeTool` probe.
- Any code/test/catalog/config/`lat.md/` modification, and any write to a sibling `entity-readiness/` folder.
- Therefore: no claim that a tool call succeeded at runtime, no measured P&L, and no proof that committed artifacts still reproduce on today's tree.

## Interpretation note

A source-only audit can establish a defect (e.g. an unwired capability gate or a resale-basis inconsistency) or an impossibility (e.g. the seven-day lead or the 547.5-day staleness threshold versus a 365-day horizon), but it cannot prove that a dispatcher path succeeds. Technical support and economic viability are reported separately for that reason.
