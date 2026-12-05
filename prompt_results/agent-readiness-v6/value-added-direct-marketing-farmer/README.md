# Value-added / direct-marketing farmer — source-only audit (v6)

Method: manual source audit only (read/grep/lat_locate). No bash, tests, lint,
live providers, or runtime probes were run (operator override). Runtime
behaviour is **not re-probed**; claims are labelled source-verified /
historical. A source-only audit must not claim runtime success.

Persona (recorded, not executed): fixed seed not probed; ruleset single
realism baseline (README); opening scenario: farm with raw milk/produce/meat
lots obtainable via harvest or `manage_livestock collect unit=kg`; horizon
365 days. Economic profitability over 365 days is therefore **Not verifiable**
in this audit (no run), only source arithmetic is reported.

## Verdict

- **Overall: Partially functional**
- Technical support: Partially functional (core loop source-wired end-to-end;
  neighbour-sale spoilage bypass and a few parity/schema gaps remain)
- Economic viability: **Not verifiable** (no fixed-seed run; register
  arithmetic below is source-derived only)

## Index (one doc per §3 stage)

1. [01-orientation.md](01-orientation.md)
2. [02-raw-supply.md](02-raw-supply.md)
3. [03-capital.md](03-capital.md)
4. [04-processing.md](04-processing.md)
5. [05-shelf-life.md](05-shelf-life.md)
6. [06-marketing.md](06-marketing.md)
7. [07-profit.md](07-profit.md)
8. [findings-and-fixes.md](findings-and-fixes.md)
9. [verification.md](verification.md)

## Lat / docs read

Direct `lat.md/*.md` non-test files named in the prompt were covered at
heading + relevant-section level (crop-operations Value-added processing /
Specialty post-harvest, marketing-channels Specialty/Direct/Forward,
tool-plumbing Livestock sales, tool-domains/tool-catalog via grep), plus
root `README.md` and `CHANGELOG.md`. `lat.md/agent-readiness.md`,
`remediation-state.md`, `code-quality-improvements.md` do **not** exist as
direct files in this tree (glob `lat.md/*.md` shows none) — recorded as a
documentation gap, verified by glob, not assumed.

## Historical lead status (re-verified in current source)

- F10-01 (specialty sells spoiled): specialty path now blocks via
  `finishedGoodSaleGate` incl. `EXPIRED_PRODUCT` — see 06-marketing.
  A distinct neighbour-sale bypass remains (F10-02).
- `record_isolation` live writer, DUPLICATE_BATCH, shelf-life write-down:
  checked in 04/05 — write-down live; no literal `DUPLICATE_BATCH` code
  exists (uniqueness is structural via sequence), Low drift.
