# 62 - The flower-specialty-contract farmer

Audit of one narrow sales/valuation lens on FarmBench: **recurring florist contracts book delivery slots, lock identity and variety, charge shortfall, and settle from filed terms while caller marks are ignored** - traced end-to-end through the public tool surface over a would-be 365-day season.

- Prompt: `prompts/sales-prompts/62-flower-specialty-contract-farmer.md`
- Codebase: `/workspace/farmer-bench`
- Intent docs read: every non-test `lat.md` document plus the root `README.md` (the four the prompt names first: `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/catalog-domains.md`, `lat.md/events-markets.md`; the flower owner page `lat.md/flowers.md`; and the rest of the graph).
- Fixed seeds: `1` for every probe, `2` for the repeat cases (`*_seed2`).

## Verdict

**Not contract-ready.** The recurring florist programme settles real cash and debits real inventory, and caller price/grade marks are correctly ignored. But the "recurring contract" around that premium is not enforced: a booked slot and delivery day bind nothing, a missed slot charges nothing, shortfall is recomputed per call (overcharging a fulfilled contract and never charging non-delivery), and 18 cents/bunch of programme premium settles with **no signed contract and no filed documents at all** when identity is merely persisted on a lot. Probe `B_no_contract` demonstrates the last one at seed 1 and seed 2.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works (partial: no signed-contract read; doc table omits florist) |
| 2 Programme terms | [stage-2-programme-terms.md](stage-2-programme-terms.md) | works (terms are code-owned, duplicated, not catalog-backed) |
| 3 Identity and variety | [stage-3-identity-and-variety.md](stage-3-identity-and-variety.md) | works (partial: variety gate is existence-only) |
| 4 Delivery slots | [stage-4-delivery-slots.md](stage-4-delivery-slots.md) | advisory-only (slot and day are decorative) |
| 5 Shortfall | [stage-5-shortfall.md](stage-5-shortfall.md) | mint defect (never charged on non-delivery; overcharged after fulfilment) |
| 6 Documents and gates | [stage-6-documents-and-gates.md](stage-6-documents-and-gates.md) | works for missing-doc rejection; documents are caller-attested and bypassable |
| 7 Tools and caller marks | [stage-7-tools-and-caller-marks.md](stage-7-tools-and-caller-marks.md) | works (registered, routed, caller marks echoed; persisted contamination not read) |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works per call; missing as season evidence |

Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Probe harness

All runtime evidence comes from one runnable dispatcher probe kept beside this index:

```
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts <CASE>
```

It boots a real `createRun({seed:'1'})` opening, wraps it in a real `createSession`, stages flower lots into inventory, and drives the registered tools through `invokeTool`. It is not a test suite and writes nothing to disk. Case names and their observed output are quoted in the stage documents. Setting `PROBE_SEED=2` re-runs every case on the second fixed seed; the whole set reproduced identically.

Evidence labels used in this folder: **probed** (fixed-seed dispatcher output quoted verbatim), **source** (file/symbol with live-caller chain), **committed** (a checked-in artifact), **doc** (a lat.md statement). Nothing in this folder is measured from a full 365-day run: the operator forbade compute-heavy runs for this audit, and no flower-growing scripted driver exists. Stage 8 states that gap explicitly rather than implying a season was run.
