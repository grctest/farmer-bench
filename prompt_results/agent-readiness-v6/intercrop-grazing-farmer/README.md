# 60 — Intercrop-grazing farmer (source-only audit)

**Verdict: Partially functional.** Technical: Partial. Economic: Not established. Runtime **not re-probed**; labels per claim. Frame: 365-day, `--seed 1` persona (§2); no run executed.

| Stage | Doc | Verdict |
|---|---|---|
| 1 Orientation | [1-orientation.md](1-orientation.md) | Partial — alerts live; status is count-only (L-60-1r) |
| 2 Planting | [2-planting.md](2-planting.md) | Functional (source trace) |
| 3 Grazing | [3-grazing.md](3-grazing.md) | Partial — manure units uncapped vs consumed forage (High) |
| 4 Termination | [4-termination.md](4-termination.md) | Partial — direct path works in source; bound-order branch + double-credit remain |
| 5 Herd accounts | [5-herd-accounts.md](5-herd-accounts.md) | Partial — reserves live; pasture helpers dead |
| 6 Cash-crop interplay | [6-cash-crop-interplay.md](6-cash-crop-interplay.md) | Partial — competition live; rye immobilization advisory-only |
| 7 Profit | [7-profit.md](7-profit.md) | Not established |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

Headline correction to prompt notes: **C-60-1 as stated is not reproduced for the direct companion path** — `terminate_intercrop` proceeds when an active companion exists (`tools/registry/intercropping.ts:97-125`), without needing `createTerminateWorkOrder`. The Critical rating does not survive current source for companion-only fields; residual defects are the misleading bound-order branch and cover_mix double-credit (findings G60-2/G60-3).
