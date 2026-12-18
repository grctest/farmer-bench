# Malting barley settlement farmer — agent-sales-readiness audit (v2)

Lens: **protein, moisture and germination specs decide contract versus feed price.**
Persona: an AI agent playing one fixed-seed (`--seed 1`) 365-day season through the
public tool surface, managing nitrogen and timing to hit the malting spec, claiming
the contract when in spec and taking the feed fallback when not.

Method: read the named `lat.md` design docs and `README.md` first, then trace the
loop through the codebase (live callers, dispatcher routes, state mutations,
settlement) and verify with fixed-seed dispatcher probes where runtime evidence
was indispensable. No test suite was run.

**Verdict: READY-WITH-GAPS.** The malting premium and feed discount are real
settled cash in two live outlets, and the spec gate genuinely changes the price.
The agent-facing loop is not yet complete: the guidance tool rejects the
arguments its own handler reads, the sales observation slice is pruned before it
shows a barley lot, stored germination never decays for malting lots, and the
committed evidence lanes for this persona never touch malting settlement at all.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Protein and terms are readable; germination is only an outlook; the sales slice is pruned away. |
| 2 | Quality | [02-quality.md](02-quality.md) | `maltingBarleyQuality` reads real stand/protein state, but germination is inherited from the purchased seed lot. |
| 3 | Premium constants | [03-premium-constants.md](03-premium-constants.md) | `MALTING_PREMIUM_CENTS_PER_BU` and `MALTING_FEED_DISCOUNT_CENTS_PER_BU` are consumed by two live settlement handlers. |
| 4 | Settlement | [04-settlement.md](04-settlement.md) | In-spec pays contract, out-of-spec pays feed; the elevator outlet applies the premium with no contract and even on a feed grade. |
| 5 | Claim status | [05-claim-status.md](05-claim-status.md) | The claim gates eligibility and rejects a missing spec with a reason; a failed spec's reason is computed and discarded. |
| 6 | Rotation memory | [06-rotation-memory.md](06-rotation-memory.md) | Rotation pressure reaches the quality product, but the N program is never cleared and leaks into the next barley crop. |
| 7 | Probe | [07-probe.md](07-probe.md) | Seed-1 probes: 600 c/bu in spec vs 356 c/bu out of spec vs 546 c/bu on a feed grade. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Value lands in cash/NAV; the committed 365-day persona evidence is cosmetic. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list.

## Evidence labels

- **source-verified** — read in this checkout (file/symbol with its live-caller chain).
- **probe-verified** — executed here through `createRun({seed:'1'})` + `createSession` + `invokeTool` (the same dispatcher the `--seed 1` CLI uses), no files written.
- **committed-artifact** — read from a checked-in artifact (`docs/reference/scripted-year-baseline.json`).
- **doc-claim** — stated in a `lat.md` document and not independently proven.

## Scope

Kept to the malting sales/valuation tree and the agentic operations around it:
planting, N program, harvest grading, contract claim, identity gates, storage,
and the two settlement outlets. Nitrogen-response math and general crop grading are
audited only where the malting sale reads them.
