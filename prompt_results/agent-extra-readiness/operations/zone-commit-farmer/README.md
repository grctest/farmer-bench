# Zone-commit farmer audit

Narrow lens: per-zone effects compose exactly once into the whole-field multiplier - is zone composition live, observable and correct?

- Prompt: `prompts/extra-prompts/operations/06-zone-commit-farmer.md`
- Declared setup for the persona walk: seed `1`, ruleset `realism_v1`, standard diversified opening, 365-day horizon; the persona completes zones, watches the whole-field multiplier after each commit, and retries a completion to test idempotency.
- Runtime: **not re-probed** (source-only batch; no dispatcher probe executed).
- Design docs read: `lat.md/scheduler.md#Coverage encoding and zone commits`, `lat.md/engine-support.md#Zone commits and spatial health`, `lat.md/scheduler.md#Coverage and zones`, `README.md`.

## Overall verdict: **Composition math is correct; the commit loop loses zone-committed inventory**

`zoneFactor` composes multiplicatively to the legacy whole-field multiplier, `applyZoneCompletion` checks the commit bit first and stamps it together with the effect, and `commitZone` is idempotent. The critical defect is in the caller: when zone commits happen inside the scheduler dispatch loop, their `FarmState` (including newly minted harvest/straw inventory lots) is merged at the end of the tick with `inventory: seedState.inventory`, discarding those lots. A second, lower-risk seam is that `applyZoneCompletion`'s `committed: false` replay result is ignored by its only caller, and the D/E commit path has no commit-bit guard of its own (only `plant` re-checks the stand).

### Technical result

- `zoneFactor` feeds the field multiplier: **verified** (internal callers in `applyProportionalFieldEffect`).
- `applyZoneCompletion` stamps the bit exactly once and returns a no-op on replay: **verified**.
- Caller honors the replay no-op: **no** (`FB-06-02`).
- Zone commit refuses partial coverage: **verified** (throws), but as `TypeError` (`FB-06-03`).
- Multiplier composition equals the legacy whole-field factor: **verified algebraically**.
- Spatial health changes once per committed zone: **verified for the bit-controlled path; D/E replay guarded only by the caller** (`FB-06-02`).
- Zone-committed inventory survives the tick: **NO** - `FB-06-01` (High), source-traced.
- Per-zone composition evidence: **weak** (`FB-06-04`).

### Economic result

`FB-06-01` can silently delete harvested grain and straw lots for zoned orders, a direct production loss in the default realism mode. It is not a profitability calibration issue but an inventory-settlement bug.

## Stage index

1. [Orientation](stage-1-orientation.md)
2. [Zone factor](stage-2-zone-factor.md)
3. [Completion](stage-3-completion.md)
4. [Idempotency](stage-4-idempotency.md)
5. [Partial coverage](stage-5-partial-coverage.md)
6. [Composition](stage-6-composition.md)
7. [Spatial health](stage-7-spatial-health.md)
8. [Evidence and settlement](stage-8-evidence-settlement.md)

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)

Finding counts: Critical 0 · High 1 · Medium 0 · Low 3.
