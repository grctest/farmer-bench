# Audit index — worker-safety / PPE farmer (agent-readiness-v6)

**Prompt executed:** `prompts/scenario-prompts/46-worker-safety-ppe-farmer.md` (source-verified re-read of the CURRENT tree; prior report folder did not exist — treated the prompt's "Current implementation notes" as historical leads only).

## Overall verdict

**Partially functional.**

- **Technical support:** **Partially functional.** All seven persona stages have registered, provider-visible tools with real handlers and engine callers. Certification exams, PPE stock, heat/strain injury rolls, workers-comp settlement and employment filings are live. Three persona-critical gaps remain: the schedule-rotation arguments are absent from the provider schema (WS-01), the safety status view omits worker injuries and comp claims (WS-02), and the two public bin-entry handlers disagree on the air input that drives dust/fire loss (WS-05). One advertised safety lever steers spend to a credential that grants no injury-rate benefit (WS-06).
- **Economic viability:** **Not verifiable** from a source-only audit. I did not run a dispatcher/season and did not invoke any model provider. The committed reference artifact (seed `3`) records all three reference attempts as `profitable: false` (committed-artifact; `lat.md/scoring.md`), and no persona-specific profitability artifact exists. Injury-prevention mechanics are priced, but persona profitability is not established.

## Scope of record (evidence parameters)

| Parameter | Value used | Basis |
|---|---|---|
| Seed | Not re-probed. Static evidence only. Committed lens artifact uses seed `3` fallback; committed historical reference attempts use seeds 1–3. | prompt hard constraint; `src/farmbench/runner/scenario-library.ts#LENS_COUNTERFACTUAL_FALLBACK_SEED` / `V6_PERSONA_COUNTERFACTUAL_SEED` |
| Ruleset | `realism_v1`, difficulty `standard`, no perturbation/observability override assumed | `src/farmbench/engine/run-config.ts#resolveRunConfig` (rulesetId at line 233, difficulty default line 207) |
| Opening scenario | `standard` (canonical, empty seed variant) | `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` |
| Horizon | 365 days / 4 phases / 1460 ticks | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#PHASES_PER_DAY`, `#TICKS_PER_CROP_YEAR` |
| Runtime probe | **Not re-probed** (no fixed-seed dispatcher probe, no tests, no live model). All claims below are **source-verified** unless explicitly labelled **committed-artifact** or **historical**. | operator instruction; no authorization for a probe |

## Stage status

| Stage | Document | Verdict | Decisive gap |
|---|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | Partially functional | WS-02: no worker injuries / comp claims in `get_safety_status` |
| 2. Certification | [02-certification.md](02-certification.md) | Partially functional | WS-06 misleading safety lever; WS-07 owner exempt from spray cert gates |
| 3. PPE | [03-ppe.md](03-ppe.md) | Fully functional | none |
| 4. Heat & ergonomics | [04-heat-ergonomics.md](04-heat-ergonomics.md) | Partially functional | WS-01 rotation/rest args hidden from provider schema |
| 5. Bin entry | [05-bin-entry.md](05-bin-entry.md) | Partially functional | WS-05 air-input parity; WS-10 inert oxygen gate |
| 6. Employment | [06-employment.md](06-employment.md) | Fully functional | none |
| 7. Profit | [07-profit.md](07-profit.md) | Not verifiable (economics) / Partially functional (cost wiring) | source-only; no persona run |

## Findings summary

| ID | Severity | Title | Stage |
|---|---|---|---|
| WS-06 | **High** | `safety_training` opportunity points at `livestock_safety`, a non-safety credential | 2 |
| WS-01 | Medium | `set_worker_schedule` provider schema hides `shiftHours`/`timeOffDays`/`housing` | 4 |
| WS-02 | Medium | `get_safety_status` omits worker injuries and workers-comp claims | 1 |
| WS-05 | Medium | `bin_entry` vs `manage_storage action=enter_bin` disagree on air input (tMax vs mean) | 5 |
| WS-07 | Medium | Owner-operated spray/equipment work bypasses certification gates | 2 |
| WS-10 | Medium | Oxygen entry gate cannot fire in an agent run (no probe writer) | 5 |
| WS-08 | Low | `bin_entry` description overstates denied-entry consequence | 5 |
| WS-09 | Low | `safetyHazardRate` has no live caller; documented as the incident pricer | 1 |

Counts: **High 1, Medium 5, Low 2** (8 total). No Critical finding: no core-loop blocker, state-corruption path, harness crash or money-mint was found on the persona's public path.

See [findings-and-fixes.md](findings-and-fixes.md) for exact file/symbol fixes and positive/negative regression scenarios, including the **Resolved since prior audit** subsection. See [verification.md](verification.md) for the verification ledger and evidence-class discipline.
