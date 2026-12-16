# Root-crop frost cellar loss — agent-readiness audit

Lens: sub-zero nights after harvest shrink and regrade unprotected potato and sugar-beet root
lots in storage. Persona: an AI agent running one fixed-seed 365-day season through the public
tool surface (no live model provider), restricted to root crops in storage.

**Verdict: READY-WITH-GAPS.** Frost exposure is priced into persisted lots at Night (quantity,
value, grade), and protection is a paid state; but the frost alert names a tool that cannot set
protection, and no paired clamp/no-clamp lens exists.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Storage quality exposes loss share and clamp condition. |
| 2 | Exposure | [02-exposure.md](02-exposure.md) | 0.5%/degree below zero, capped 5%. |
| 3 | Night writer | [03-night-writer.md](03-night-writer.md) | Night applies once and regrades the lot. |
| 4 | Protection | [04-protection.md](04-protection.md) | `protect_clamp` is paid; the alert points elsewhere. |
| 5 | Profit | [05-profit.md](05-profit.md) | Lower grade settles everywhere; no counterfactual. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
