# Prompt: The grain-bin dust-fire farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: hot humid grain and bin dust-fire or mycotoxin risk** whose edge is cooling and drying grain so bins stay safe. The purpose is to find out whether this narrower grain-safety tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works. This is an audit: treat every mechanic as potentially advisory-only or missing and set out to uncover that rather than assuming it works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/environmental-systems.md` — Worker safety and bin-entry hazards.
- `lat.md/crops.md` — Grain moisture, drying, storage, and spoilage.
- `lat.md/compliance-trade.md` — Mycotoxin limits, smoke damage, and market dockage.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — bin and drying tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, grain storage and safety gates, work orders, and the public tool surface are supposed to work, and what a bin-safe operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this grain-safe farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent monitors bin dust-fire risk and mycotoxin indices, gates unsafe bin entries, dries wet grain, and accounts for smoke-damaged grades and spoilage. It does not chase livestock or marketing — grain safety is the whole edge, and this audit specifically tests whether hot humid bins create real loss or only advisory scores.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — does the agent see bin moisture, temperature, dust-fire score, and spoilage state?
2. **Risk score** — `binDustFireRisk`; does hot humid grain raise a real, actionable score?
3. **Entry gating** — `binEntryAllowed`, `recordBinEntry`; are unsafe entries actually blocked and logged?
4. **Dust-fire loss** — `BIN_DUST_FIRE_LOSS_THRESHOLD`, `BIN_DUST_FIRE_LOSS_SHARE`; does a fire truly destroy or smoke-damage grain?
5. **Mycotoxin and spoilage** — `mycotoxinRiskIndex`, `wetBinSpoilageBu`; does damp grain spoil and dock?
6. **Settlement** — are smoke-damaged grades and spoilage reflected in delivered bushels and revenue?
7. **Profit** — does a fixed-seed 365-day year reward cooling and drying and punish hot bins, or are scores cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/bin-entry.ts#` (`binDustFireRisk`, `recordBinEntry`) — is the score real and entry recorded?
- `src/farmbench/engine/bin-entry.ts#` (`BIN_DUST_FIRE_LOSS_THRESHOLD`, `BIN_DUST_FIRE_LOSS_SHARE`) — is dust-fire loss actually applied?
- `src/farmbench/engine/drying.ts#` (`mycotoxinRiskIndex`, `wetBinSpoilageBu`) — does damp grain really spoil?
- `src/farmbench/engine/drying.ts#binEntryAllowed` — is the safety gate enforced, not just computed?
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do bin risks and entry tools surface with enabling schemas?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit field agronomy, livestock, or energy except where a bin-safety decision directly changes them. The lens is whether dust-fire and mycotoxin risk are live and consequential for grain value, or advisory only.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY`, `src/farmbench/engine/lender.ts#warehouseReceiptKey`.
- Relevant changed files: `src/farmbench/engine/drying.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/crop-quality.ts`.
- Resolved since the matching audit: smoke-damage grade overwrite is resolved; hard entry gate, ledger loss and single discount authority remain live.
- Remaining high-priority caveat: [Medium] there is no seeded Night dust-fire event (loss is reachable only through an agent-chosen bin entry) and the oxygen probe has no writer.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/findings-and-fixes.md`.
