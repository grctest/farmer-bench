# Regulator counterparty — findings and fixes

### R-01 — Medium — Regulator one-hit-per-day suppression never matches the writer

`adjustReputation` compares `reason` against the violation-kind key while `recordViolationReputation` passes a `violation: ` prefix, so the suppression branch is unreachable.

**Fix:** `reputation.ts:212-222,279-291` — key marks by the full reason or pass the bare kind.

**Positive regression:** Two writes in one day apply one hit.

**Negative regression:** Two writes in one day apply two hits; test must fail after fix.

### R-02 — Low — No regulator-specific status slice in observation

Generic counterparty slice exposes score/band but not open obligations or next filing action.

**Fix:** `observe-views.ts` — add a regulator slice sourced from `COUNTERPARTY.regulator`.

**Positive regression:** A late filing surfaces score, band and enabling tool.

**Negative regression:** A late filing remains notice-only; test must fail after fix.