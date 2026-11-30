# Findings and fixes — crops only farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

## Still open in current source

### CRO-01 — High — crops-only economics unproven

**Finding (source-verified).** No fixed-seed crops-only margin is published. `README.md:3` and `docs/reference/scripted-year-baseline.json` cover a mixed crop-and-layer script unprofitable on seeds 1–3. No dispatcher probe was run.

**Fix.** Add a seed-1 crops-only driver with an asserted positive NAV delta and terminal-state check.

**Positive regression scenario (proposed).** rotation ends day 365 with balanced ledger and positive NAV.

**Negative regression scenario (proposed).** undelivered seed → no stand, no charge.

### CRO-02 — Medium — `scheduleHaulBooking` is an internal helper presented as a capability

**Finding (source-verified).** `tools/registry/logistics.ts#scheduleHaulBooking:598` has no tool registration; the only public path is `sell_spot` with `scheduleHaul:true` (`markets-tool-sell-spot.ts:71,305`). The prompt explicitly flags this helper-vs-tool distinction. The schema description still does not explain it, though the `DELIVERY_REQUIRED` rejection reason at `:301` now names `scheduleHaul=true` as an option; no `receivableDueDay` field exists in sale results.

**Fix.** Document `scheduleHaul`/`deliverySlot` in the `sell_spot` schema description and add `receivableDueDay` to sale results.

**Positive regression scenario (proposed).** `sell_spot scheduleHaul:true` books and settles once.

**Negative regression scenario (proposed).** a direct `scheduleHaulBooking` call is not discoverable as a tool.

### CRO-03 — Medium — zone behaviour unavailable on standard ruleset

**Finding (source-verified).** Per-zone VRI/coverage work orders require `--ruleset realism_v1`; `run-config.ts#isCanonicalStandardConfig` keeps standard runs bit-identical (README:13–14). A strictly crops-only agent on the default ruleset cannot use zone slicing and sees no tool-level signal. No `zoneCapable` field was found in field status (the `strict` field at `observe.ts:386` belongs to the spray-label observation, not field status).

**Fix.** Publish `ruleset` and `zoneCapable` in `get_field_status` and name the enabling run flag in zone-related rejections.

**Positive regression scenario (proposed).** a `realism_v1` field exposes zones; a standard field does not.

**Negative regression scenario (proposed).** a zone request under `standard` returns a specific code rather than a silent no-op.

### CRO-05 — Low — soil-test latency not published as a deadline

**Finding (source-verified).** `soil_test` results arrive after 1–3 business days (`lat.md/crop-operations.md`, `engine/soil-test.ts`), but no `resultDueDay` field was found in field status or observations, so the recommendation cannot be scheduled through observation.

**Fix.** Add `resultDueDay` to soil-test rows and a named deadline in observation.

**Positive regression scenario (proposed).** after `soil_test`, observation shows the due day.

**Negative regression scenario (proposed).** before the due day, lime recommendation is unavailable.

## Resolved since the prior audit

- **CRO-04 resolved** — the opportunity slice reserves a persona-critical slot via `observe.ts#PERSONA_CRITICAL_OPPORTUNITY_IDS`; proposed orders no longer consume seed before binding.

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`. Changed files: `src/farmbench/engine/drying.ts`, `src/farmbench/engine/crop-completion.ts`, `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Persona profitability is not claimed where no fixed-seed persona driver exists.
