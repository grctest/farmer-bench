# Stage 6: Certification gates

Does a missing certification block the channel through the dispatcher?

## Design intent

lat.md/compliance-trade#Certifications: active certifications gate premium channels.

## Source-verified evidence

- `sell_direct` resolves `activeCertifications` from state and catalog definitions (`market-channels.ts:425-432`) and rejects with `CERTIFICATION_REQUIRED` (`:433-447`).
- Only `food_hub` declares `requires_certification` (`markets.json:160`); other direct channels have no gate by design.
- Certification premium withholding is separately posted/warned with `enablingTool: log_certification_record` (`:1047-1057`).

## Verdict

WORKS (gate) / GAP (diagnostic) — blocked, but the rejection lacks the enabling tool.

No stage-specific defect found; see `findings-and-fixes.md` for cross-cutting gaps.

---

Back to [README](README.md) · [Findings and fixes](findings-and-fixes.md)
