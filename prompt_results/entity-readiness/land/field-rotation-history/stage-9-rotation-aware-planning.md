# Stage 9 — Rotation-aware planning (field history)

Verdict: **Partially functional** [source-verified].

- `plantingRotationQuality` is read before planting and returns the zoned penalty when zones exist, else `rotationAcceptance × legume credit`.
- A too-short interval or consecutive susceptible crop is penalised (never refused by design), and the penalty is visible in `get_field_status`.
- **Gap FH-A**: zoned fields also receive `refinedRotationQualityFactor` in agronomy, so the published factor is applied twice; the agent sees one number but the stand gets two multiplications.
- Trace: `field-history.ts#plantingRotationQuality`, `agronomy.ts:2038-2042`.
