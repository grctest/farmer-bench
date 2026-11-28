# Audit pack index — non-crop insurance claim farmer

Re-run against current `src/` and `lat.md` (2026-11-28). This pack fully replaces the previous stale content. Lens: policy encode/decode, the 80% coinsurance requirement and the 30-day claim-notice rule turn a damaged bin or structure into a real, bounded indemnity.

**Verdict: PARTIAL.** Policy integrity, coinsurance and notice are live and state-derived, but a no-incident/no-event asset fallback can pay up to the sum insured, and no season artifact proves a bounded single posting.

## Evidence legend

- **source-verified** — direct source read with caller chain.
- **runtime-probed** — fixed-seed CLI probe attempted; result recorded.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json`.

Probe command for every stage: `bun src/farmbench/cli.ts run --seed 1` (fixed seed 1). **Runtime status:** `bun` absent; Node 26 cannot load `bun:` imports (`ERR_UNSUPPORTED_ESM_URL_SCHEME`), so no fresh dispatcher delta was produced. No committed non-crop claim lens exists.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Policy integrity | [stage-1-policy-integrity.md](stage-1-policy-integrity.md) | works |
| 2 Coinsurance | [stage-2-coinsurance.md](stage-2-coinsurance.md) | works |
| 3 Notice window | [stage-3-notice-window.md](stage-3-notice-window.md) | works |
| 4 Bounded recovery | [stage-4-bounded-recovery.md](stage-4-bounded-recovery.md) | mint defect |
| 5 Outcome | [stage-5-outcome.md](stage-5-outcome.md) | evidence gap |

Findings: [findings-and-fixes.md](findings-and-fixes.md) — 4 findings (1 High / 1 Medium evidence / 2 Low), plus now-fixed items.

## Grounding docs

`lat.md/enterprise-economics.md#Upkeep, insurance, and lending`, `lat.md/information-programs.md#Insurance`, `lat.md/finance-night.md#Insurance and payroll`, `lat.md/events-markets.md#Event magnitude and breadth`, `lat.md/finance.md#Ledger`, `lat.md/tool-catalog.md#Money and risk`.
