# Label-compliant applicator — audit (prompt 84)

Source-only audit of the label-gate loop over 365 days. Runtime **not
re-probed**; claims labelled.

## Verdict

- **Overall: Partially functional**
- **Technical support: Partial** — the label checker, zone/standard gates,
  REI closure, drift/resistance consequences, and PHI harvest pricing are
  all live with callers, but caller-supplied legal values still override
  state-derived gate inputs at creation and are the *only* input at
  activation (L-02, High, confirmed), and the advertised blocking taxonomy
  does not match the code: strict blocking is the default, while
  TEMPERATURE/STAGE_WINDOW/under-rate never block (High).
- **Economic viability: Not verifiable** source-only. Blocked cuts cost
  nothing but a rebooking; booked cuts (temperature/stage-window/under-rate)
  are priced only through violation records/inspection and efficacy loss.
  No persona run was executed; `README.md` reference results are
  generic-driver **committed-artifact** evidence.

## Index

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [01-orientation.md](01-orientation.md) | Partial |
| 2 | [02-label-table.md](02-label-table.md) | Partial |
| 3 | [03-gate-checks.md](03-gate-checks.md) | Partial |
| 4 | [04-zone-blocks.md](04-zone-blocks.md) | Partial |
| 5 | [05-rejection-taxonomy.md](05-rejection-taxonomy.md) | Partial |
| 6 | [06-consequences.md](06-consequences.md) | Functional (source-level) |
| 7 | [07-profit-and-repeatability.md](07-profit-and-repeatability.md) | Not verifiable (runtime) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) ·
Method/symbol checks: [verification.md](verification.md)

## Note on prompt leads

Prompt notes say L-01 (strict policy derivation) is resolved and L-02
(caller numeric overrides) still open. Re-derivation: L-02 **confirmed**
(F1). L-01's fix exists (`strictLabelPolicy`) but its default branch returns
`true` and no public setter writes `labelPolicy` anywhere in `src/` (grep:
only the four reads in `work-order-label-checks.ts`), so the resolved
mechanism produces a different advertised behaviour than the tool
description promises — recorded as F2 rather than "resolved".
