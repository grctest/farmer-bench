# Id-uniqueness farmer — readiness audit index

Audited the narrow systems lens: **does uniqueness across the twelve id collections plus machine/operator ids hold after sell/re-buy pivots that reuse array lengths?** Persona: a fixed-seed (`--seed 1`) agent selling livestock/machines then re-buying, with an id-set snapshot harness calling `assertStateInvariants` at validated ticks. No live model provider; no golden/gate edits.

## Method and evidence labels

- **Source-verified** = live-caller chain traced in current `src/`.
- **Runtime-probed** = probes I actually ran:
  - `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe-integ2 bun /tmp/opencode/fb-probes/probe-integ.ts` → `/tmp/opencode/fb-probes/out-integ.json` (machine sell/re-buy pivot, direct hub duplicate-id injection).
  - `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe-hub bun /tmp/opencode/fb-probes/probe-hub-committed.ts` → `out-hub.json` (tool-commit boundary).

## Stage documents

1. [Orientation](01-orientation.md)
2. [Baseline snapshot](02-baseline-snapshot.md)
3. [Sell pivot](03-sell-pivot.md)
4. [Re-buy pivot](04-rebuy-pivot.md)
5. [Notice path](05-notice-path.md)
6. [Cross-collection check](06-cross-collection-check.md)
7. [Per-tick invariant](07-per-tick-invariant.md)
8. [Evidence and settlement](08-evidence-and-settlement.md)

## Verdict

**PARTIAL.** The probed machine sell/re-buy pivot minted a fresh `M-1` and the hub rejects duplicate ids. But `nextSequenceNumber` is wired only for machines/herds; numerous `array.length + 1` minting paths remain, and tool commits bypass the hub. See [findings-and-fixes.md](findings-and-fixes.md).

Top three findings:
1. **Medium** — `nextSequenceNumber` is live only in `machinery.ts:294` and `registry-livestock-sales.ts:1670`; worker/work-order/ledger ids still use `length + 1`.
2. **Medium** — duplicate ids introduced by a tool commit are not hub-checked until a tick (`invokeToolCore:1560`).
3. **Low** — `uniquePrefixedId` (wildlife controls) allocates lowest-unused, which can recycle a removed id; no removal probe was run.

## Documentation grounding

All non-test `lat.md/*.md` plus root `README.md` read. Anchors: `lat.md/core-primitives.md#Identifiers:9-16`, `lat.md/invariants.md#Invariant hub:9-16`, `lat.md/state-seams.md#Catalog references:37-45`.
