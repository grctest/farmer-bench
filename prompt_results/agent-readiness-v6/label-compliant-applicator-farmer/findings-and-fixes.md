# Findings and fixes — the label-compliant applicator farmer

Severity: **Critical** (core-loop blocker, corruption, crash, mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, agent friction) · **Low** (localized schema/document/helper drift).

Every finding states the exact source location, the fix, and a positive and negative regression scenario. Status is source-verified as of this audit; no runtime probe was executed.

## L-01 — Strict label refusal is an opt-in per-call flag, not a durable farm policy

- **Severity:** High
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `sprayLegalContextWithBuffer` reads `strict`/`strictLabelMode`/`strict_label_mode` from each call (`tools/work-order-planning.ts:404-405,482`); `checkZoneSprayBlocks` gates on `legal?.strict === true` (`tools/work-order-label-checks.ts:447,482`); `STRICT_BLOCKING_LABEL_REASONS` adds stage/pollinator/rate/annual/RUP/wind/drift/rainfast/inversion (`:291-312`). The `spray_field` description documents the flag (`tools/registry/field-work.ts:147`).
- **Why it matters:** A label lawyer whose edge is legality must remember the flag on every booking; omitting it silently downgrades a refusal to a priced violation, so the persona cannot be said to run a never-rejected program by default.
- **Fix:** Persist a run/field `labelPolicy: strict|standard` in runConfig and derive `strict` from state; if a caller still supplies `strict`, echo it in `ignoredArgs` and log a mismatch notice.
- **Positive regression:** A strict-policy field with an over-rate passes `strict` from state and `createSprayWorkOrder` returns `LABEL_VIOLATION` with `MAX_RATE`.
- **Negative regression:** The same over-rate call under standard policy books the order and returns a `warnings` entry plus a recorded `spray_label` violation.

## L-02 — Legal timing and buffer inputs are caller-overridable at the gate

- **Severity:** High
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `sprayLegalContextWithBuffer` gives numeric caller values precedence over state-derived `harvestDay`, `hoursSinceApplication`, `plantBackElapsedDays` and `distanceToSensitiveM` (`tools/work-order-planning.ts:395-411,460-483`); the checker consumes those overrides (`tools/work-order-label-checks.ts:457-463`, buffer at `:443-445`). Mitigation: plant-back falls back to the persisted `plantBackAppliedDay`/`Year` stamp when no override is supplied (`:424-431`).
- **Why it matters:** An agent can book inside PHI/REI/buffer by supplying convenient hours or distance; the gate then sees no violation even though field state says otherwise.
- **Fix:** Make active state stamps authoritative: when `field.rei.untilTick` or a plant-back stamp is active, ignore caller overrides (echo in `ignoredArgs`); require a supervisor attestation seam for any manual timing override.
- **Positive regression:** A field with an active REI stamp blocks booking even when the caller supplies `hoursSinceApplication=999`.
- **Negative regression:** The same field with a caller-supplied large `hoursSinceApplication` books because the override replaced the derived value.

## L-03 — `reiEntryOutcome` is a dead helper; REI override consequence lives elsewhere

- **Severity:** Medium
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `reiEntryOutcome` is defined at `engine/crop-interventions.ts:359` with no caller outside that file (full-tree grep). By contrast `reiOverrideConsequence` has live callers in `crop-interventions.ts` and `registry-work-order-activation.ts`, and `REI_OVERRIDE_MODES` (`engine/state/foundation-seams.ts:101`) is published read-only by `w3-read-tools.ts`.
- **Why it matters:** A reader could cite the wrong REI consequence path; the persona needs the real activation-side override, not the unused shim.
- **Fix:** Delete `reiEntryOutcome` or make `crop-interventions.ts` call it from the same branch as `reiOverrideConsequence`.
- **Positive regression:** An override booking produces exactly one persisted illness/WPS consequence through the live caller.
- **Negative regression:** A second caller of the shim would double-charge the same override consequence.

## L-04 — Zone-acre lookup prefers `field.zones` over `managementZones` for a shared id

- **Severity:** Medium
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** `resolveZoneRequest`/`acresForZoneCreate` (`tools/registry-work-order-zones.ts:213+`) look up `field.zones[].acres` first and only then `field.managementZones[].acres`; `fieldZoneIds` unions both seams (documented in `lat.md/tool-domains.md`). A zone id present in both resolves to the realism-seam acreage.
- **Why it matters:** A management zone id on a realism field can book a different acreage than the one the agent saw in its zone read, mispricing rate × acres.
- **Fix:** Reject ambiguous ids present in both seams with `AMBIGUOUS_ZONE`, or require an explicit `zoneSeam` argument; validate the resolved acres against the read tool.
- **Positive regression:** A single-seam zone id books exactly the read acres.
- **Negative regression:** A duplicated id across seams books `field.zones` acres while the observation reports `managementZones` acres.

## L-05 — Prompt/older audit rejection taxonomy is narrower than current source

- **Severity:** Low
- **Status:** Open — source-verified in current source; runtime not re-probed.
- **Evidence:** Current `BLOCKING_LABEL_REASONS` is `{PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED}` (`tools/work-order-label-checks.ts:276-283`), and `lat.md/tool-domains.md` documents all five. Prior report L-01 quoted only the first four.
- **Why it matters:** Stale four-reason taxonomy understates the gate and could mislead a re-audit.
- **Fix:** Keep this audit as the current snapshot; no source change needed.
- **Positive regression:** An unlabelled product returns `LABEL_VIOLATION/CROP_UNLABELED` at creation.
- **Negative regression:** A labelled product with no legal cut books normally.

