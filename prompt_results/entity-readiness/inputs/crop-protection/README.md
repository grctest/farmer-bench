# crop protection SKUs - FarmBench individual-entity readiness audit

Input: crop-protection products. Prompt:
`prompts/plan-prompt/input-08-crop-protection.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: five catalog SKUs load; `applySprayWorkOrder` and
  `createSprayWorkOrder` enforce label/PHI/REI/buffer and debit inventory, and
  `resistanceFactorAfterSpray` is single-sourced. A `rate_l_ac` path bypasses the
  label max-rate block, `LABEL_RATE_EXCEEDED`/`INCOMPLETE_TICKET` are unregistered,
  and the annual maximum rate is not enforced.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity and catalog | fully functional |
| 2 | Purchase and inventory | fully functional |
| 3 | Application mechanics | partially functional |
| 4 | Best and worst use | fully functional |
| 5 | Enterprise interaction | fully functional |
| 6 | Observation and alerts | fully functional |
| 7 | Failure modes and recovery | partially functional |
| 8 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/catalog/data/products/crop_protection.json`: five SKUs
  (`herbicide-broadleaf`, `herbicide-grass`, `insecticide-generic`,
  `fungicide-generic`, `fungicide-blight`).
- `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS`,
  `#checkApplicationLabel`, `#LABEL_RATE_EXCEEDED`, `#resistanceFactorAfterSpray`.
