# Invariant-violation probe - testing-readiness record

Prompt: `prompts/testing_prompts/13-invariant-violation-probe.md` (file 13 of 15).

## Scenario

- Fixed seed: `1`; attempt to create impossible states through legal-looking tool calls: over-span org charts, cycles, unknown work-order operations, overlapping coverage runs, unbalanced postings, over-capacity herds, bad factory options, masks beyond caps, active systems without domains, off-by-one money/units.
- Evidence labels: **source-verified** (read this session), **historical** (`CHANGELOG.md`). No **runtime probe**: FarmBench requires Bun and this environment has only Node; the invariant hub was not executed.

## Documents

| Document | Covers |
|---|---|
| [validator-families.md](validator-families.md) | hub order, foundation/org, scheduler coverage, ledger, livestock/environment, domains |
| [recovery-and-boundaries.md](recovery-and-boundaries.md) | rejection attribution, session recovery, batch caveat, money/units guards |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact fixes |

## Headline

The fail-fast design holds in source: one hub runs at every validated tick, after every dispatched mutation and on snapshot reads; each family delegates to a focused module; and a rejection leaves the session state unchanged with a single-subsystem message. The only structural caveat is the documented independent-application semantics of `invokeBatch`, which is not a rollback boundary.
