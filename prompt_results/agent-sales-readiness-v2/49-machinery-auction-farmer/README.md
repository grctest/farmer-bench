# 49 - The machinery-auction farmer (agent-sales-readiness v2)

Re-run of the machinery-auction lens: hammer from book, condition, hours, age and
seeded noise; reserve failure and relist cost. Scope is one persona playing a
full 365-day season through the public tool surface, not the whole farming life.

- Prompt: `prompts/sales-prompts/49-machinery-auction-farmer.md`
- Codebase: `/workspace/farmer-bench`
- Fixed seed used for every live probe in this report: `--seed 1`
- Result folder: `prompt_results/agent-sales-readiness-v2/49-machinery-auction-farmer/`
- Operator constraint honoured: no test suite and no full-year run was executed
  for this audit. Findings rest on source/caller traces plus short dispatcher
  probes on the opening state, and on the committed seed-1 reference artifact
  for the 365-day claim.

## Verdict

**NOT READY as an auction-driven agent loop, although the hammer/settlement core
is real.** Listing, seeded hammer, reserve gating, relisting and cash settlement
all have live dispatcher callers, and the sale posts real money
(seed-1 probe: gross `934,384c`, net `891,352c`, machine removed). But the
decision loop is not agent-ready:

1. the only pre-listing estimate tool, `get_auction_quote`, rejects
   `machineId`/`herdId`/`speciesId`/`head` at the dispatcher schema and with no
   arguments silently returns a default livestock quote;
2. the auction realises far more than the machinery NAV mark and more than the
   direct-sale quote (seed-1 probe: `891,352c` net vs `337,500c` NAV on the
   opening utility tractor, 2.64x), so liquidation is a NAV pump rather than a
   market discount;
3. a reserve failure makes the lot invisible in observation while it keeps
   occupying one of the 32 lifetime auction slots, and the observation hammer
   estimate can differ from settlement by nearly 2x for an in-run purchase
   (`549,130c` shown vs `1,045,963c` settled on `M-1`).

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | partial - no pre-listing auction guidance in observation; `get_auction_quote` schema-dead |
| 2 Hammer inputs | [stage-2-hammer-inputs.md](stage-2-hammer-inputs.md) | works - book, condition, hours, age and noise all move the hammer |
| 3 Reserve gate | [stage-3-reserve-gate.md](stage-3-reserve-gate.md) | works - failed reserve blocks settlement and keeps the machine |
| 4 Settlement | [stage-4-settlement.md](stage-4-settlement.md) | works in cash; broken in accounting basis (equipment can go negative) |
| 5 Relist cost | [stage-5-relist-cost.md](stage-5-relist-cost.md) | works; documentation contradicts itself |
| 6 Auction tools | [stage-6-auction-tools.md](stage-6-auction-tools.md) | partial - list/settle/relist reachable; caller price rejected; quote tool unreachable |
| 7 Determinism | [stage-7-determinism.md](stage-7-determinism.md) | works - same seed/day/machine reproduces the same hammer; same-day relist cannot redraw |
| 8 Settlement evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | works for cash; NAV and buyer-standing evidence is one-sided |

All findings with severity and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Evidence legend

- **source-verified** - file/symbol read with its live-caller chain in this session.
- **probe** - short fixed-seed (`--seed 1`) dispatcher-level script run outside the
  repo during this audit; observed JSON is quoted in the stage document.
- **committed-artifact** - checked-in reference data
  (`docs/reference/scripted-year-baseline.json`), not re-executed here.

## Design docs and code consulted

Read in full for this lens: `README.md`, `lat.md/machinery-labor.md`,
`lat.md/events-markets.md`, `lat.md/scoring.md`, `lat.md/tools.md`,
`lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`,
`lat.md/scheduler.md`, `lat.md/simulation.md`, `lat.md/finance.md`,
`lat.md/invariants.md`, `lat.md/architecture.md`, `lat.md/state-model.md`,
`lat.md/state-seams.md`, `lat.md/provenance-integrity.md`,
`lat.md/engine-support.md`, `lat.md/core-primitives.md`,
`lat.md/design-decisions.md`, `lat.md/glossary.md`, `lat.md/season-workflows.md`.

Primary source files: `src/farmbench/engine/machinery.ts`,
`src/farmbench/tools/registry/machinery-auction.ts`,
`src/farmbench/tools/registry/machinery.ts`,
`src/farmbench/tools/registry/quotes.ts`,
`src/farmbench/tools/registry.ts`,
`src/farmbench/tools/input-schema-fallbacks.ts`,
`src/farmbench/engine/observe-views.ts`,
`src/farmbench/engine/observe-views-slices.ts`,
`src/farmbench/engine/observe.ts`,
`src/farmbench/engine/scoring.ts`,
`src/farmbench/engine/quote.ts`,
`src/farmbench/engine/scheduler/work-orders.ts`,
`src/farmbench/engine/state/invariants-foundation.ts`,
`src/farmbench/engine/state/invariants-community.ts`,
`src/farmbench/runner/dispatcher.ts`.
