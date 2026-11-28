# Audit pack index — agritourism season revenue farmer

Re-run against current `src/` and `lat.md` (2026-11-28). This pack fully replaces the previous stale content. Lens: seasonal offerings, headcount gating, the non-crop policy requirement, standing-scaled gross and separate labour postings produce real agritourism cash.

**Verdict: PARTIAL.** The offering is a real gated action with two balanced ledger postings, but the standing source is hard-coded to the first neighbour, two cited helpers are advisory/disclosed only on failure, and no season artifact proves the outcome.

## Evidence legend

- **source-verified** — direct source read with caller chain.
- **runtime-probed** — fixed-seed CLI probe attempted; result recorded.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`.

Probe command for every stage: `bun src/farmbench/cli.ts run --seed 1` (fixed seed 1). **Runtime status:** `bun` absent; Node 26 cannot load `bun:` imports (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), so no fresh dispatcher delta was produced. No committed agritourism lens exists either.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works / policy not disclosed |
| 2 Gates | [stage-2-gates.md](stage-2-gates.md) | works |
| 3 Engine-authoritative gross | [stage-3-engine-authoritative-gross.md](stage-3-engine-authoritative-gross.md) | works / standing source risk |
| 4 Separate postings | [stage-4-separate-postings.md](stage-4-separate-postings.md) | works |
| 5 Outcome | [stage-5-outcome.md](stage-5-outcome.md) | evidence gap |

Findings: [findings-and-fixes.md](findings-and-fixes.md) — 4 findings (2 Medium / 2 Low), plus now-fixed items.

## Grounding docs

`lat.md/enterprise-economics.md#Diversified enterprises`, `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`, `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/finance.md#Ledger`, `lat.md/community-welfare.md#Community standing`.
