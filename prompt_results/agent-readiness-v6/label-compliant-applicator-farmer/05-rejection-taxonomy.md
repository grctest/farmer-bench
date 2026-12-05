# 84 / Stage 5 — Rejection taxonomy

Prompt expectation to verify: blocking reasons for public spray booking are
exactly `PHI, REI, PLANT_BACK, BUFFER`. Current code differs (**source-verified**).

## Actual taxonomy

Blocking sets (`tools/work-order-label-checks.ts:276-313`):

- **Base (always block):** `PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED`
  (`BLOCKING_LABEL_REASONS`), plus unknown product ⇒ per-zone
  `CROP_UNLABELED` (`:373-382`).
- **Strict additions:** `STAGE_CUTOFF, POLLINATOR, MAX_RATE, ANNUAL_RATE,
  RUP_UNCERTIFIED, WIND_SPEED, DRIFT_OFF_TARGET, RAINFAST, INVERSION`
  (`STRICT_BLOCKING_LABEL_REASONS`).
- **Strict is the default:** `strictLabelPolicy` returns `true` when neither
  `legal.labelPolicy` nor `runConfig.labelPolicy` is configured
  (`:337-348`), and `checkZoneSprayBlocks` ORs caller `strict===true`
  (`:463-464`). No writer of `labelPolicy` exists in `src/` (grep: only the
  four reads) and `sprayLegalContextWithBuffer` never sets `labelPolicy` —
  caller `strict:false` therefore **cannot** turn strict off at creation
  (it sets `legal.strict`, which is OR-ed, never AND-ed).
- **Never block (booked/priced):** `TEMPERATURE`, `STAGE_WINDOW`, and
  under-rate (<85% of max). These are recorded as violations/warnings by
  `applySprayLabelChecks` (`:194-213`) when the booking reaches it — note
  strict-blocked attempts return at creation *before* `applySprayLabelChecks`,
  so blocked cuts leave no violation record (attempts are free).
- **Pre-gate layers in `spray_field` invoke** (`field-work.ts:363-438`):
  closed-window block, drift decision `PRECONDITION_FAILED`
  (`driftComplaintRisk`/`sprayDriftDecision`, tolerance authority in
  `engine/community.ts`), scouting/resistance `sprayThresholdBlock`,
  `LABEL_RATE_EXCEEDED` max-rate pre-check, `DUPLICATE_SPRAY` — several
  cuts therefore block under *different codes* before the label gate.

## Economics of the mismatch (F2, High)

The `spray_field` description (`field-work.ts:353`) promises: standard =
book+price pollinator/rate/RUP/wind/rainfast/inversion; pass `strict` to
hard-block them. In a default run the opposite happens: those cuts block
with `LABEL_VIOLATION` and there is no public way to select standard.
A label-lawyer agent that follows the description (e.g. books an over-rate
pass expecting a priced violation) gets a refusal; an agent that relies on
TEMPERATURE/STAGE_WINDOW blocking gets a booked pass. Either direction is
materially misleading; the failure mode is safe-side for strict cuts only.

## Stage verdict: Partial

Every pure-checker reason is traced to block/book/pre-gate (above), but the
public taxonomy ≠ advertised taxonomy, and the policy cannot be selected
through the tool surface.
