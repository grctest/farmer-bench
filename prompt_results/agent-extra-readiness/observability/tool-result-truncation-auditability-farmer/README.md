# Tool-result truncation auditability - agent-readiness audit

Lens: an oversized tool read must be truncated into an auditable digest and
preview that still preserves decision-critical fields.
Persona: an agent whose field-zone read exceeds the tool-result cap on a fixed
seed (`--seed 1`): capture the bound payload, verify its digest against the
original, and check whether critical alerts and enabling tools survived.

**Verdict: READY.** Bounding is conservative, the digest is a canonical hash of
the full original, and the preview front-loads critical alerts, deadlines,
cash flow and herd care with explicit dropped-id counts. The remaining gaps are
cosmetic: the critical block can be sliced mid-JSON, and the agent has no
manifest of what the preview omits beyond the digest.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | The bound shape is explicit in the envelope. |
| 2 | Conservative sizing | [02-conservative-sizing.md](02-conservative-sizing.md) | Estimator over-counts; cycles fail closed. |
| 3 | Digest and preview | [03-digest-and-preview.md](03-digest-and-preview.md) | `canonicalHash` of the full original. |
| 4 | Critical survival | [04-critical-survival.md](04-critical-survival.md) | Alerts/deadlines/cash/herd care first. |
| 5 | Cache honesty | [05-cache-honesty.md](05-cache-honesty.md) | Bound applied after projection; cache is memo-only. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
