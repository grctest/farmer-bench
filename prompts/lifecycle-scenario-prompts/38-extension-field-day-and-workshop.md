# Prompt: The extension field-day and workshop farmer

You are auditing FarmBench for agentic readiness under **one narrow multi-day lifecycle: a farmer spends time at an extension field day, a clinic or a workshop, and then relies on its knowledge and the farm's own records instead of guessing**. The purpose is to find out whether knowledge-building, document reading and the farm memory actually feed later decisions — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a training or document that no decision reads is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md#Advice and rumours` — advice source, accuracy/bias, error band and standing.
- `lat.md/information-programs.md#Professional consultations` — paid advisers and paid advice quality.
- `lat.md/agent-memory.md#Memory sections`, `#Updates and patches`, `#Archival` — what the farm remembers and how it is patched.
- `lat.md/compliance-trade.md#Documents and label constraints` — what a document actually tells the farmer.
- `lat.md/error-model.md#Validation boundaries` — malformed/unknown ids on these reads.

From these documents first, understand what an event or document grants, how a knowledge flag changes advice error, and how the memory/scratchpad is intended to be used.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer planning a week around a field day. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Attend a workshop/clinic, pay its fee and owner-hours, read the relevant documents and the farm's own memory, then use the resulting advice/decision. Record the knowledge change, the advice error band and the subsequent decision.

## 3. Trace the multi-day loop

Walk each stage and check that the knowledge actually changes a decision (not a cosmetic flag):

1. **Event discovery** — does `attend_event` publish the available events, their cost and the advice source they tighten?
2. **Attendance** — does attending charge the fee and owner-hours, set the documented knowledge flag and refuse an unknown/repeated event cleanly?
3. **Advice quality** — does the flag actually narrow the advice source's error band (`adviceQualityMultiplier` / `advisorStandingReport`) on the next read?
4. **Document reading** — does `get_document` return the real document content/eligibility from state, not hard-coded text, and handle unknown ids?
5. **Memory** — does `get_memory` return the current scratchpad/sections, and does a patch/archival read update it without losing prior notes?
6. **Decision link** — do the newly acquired knowledge/document/memory change a field, buying or compliance decision on the same seed?
7. **Staleness/expiry** — do advice and documents show their date/validity, and does stale advice widen the band or get refused?
8. **Evidence** — does a fixed-seed training/day result in a measurable change vs a control that skipped it?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check that event knowledge and documents are wired to advice and decisions. Specifically verify:

- `src/farmbench/tools/registry/info-events.ts#infoEventsToolEntries` — `attend_event` handler, event catalog and knowledge flag
- `src/farmbench/tools/registry/documents.ts` — `get_document`
- `src/farmbench/tools/registry/memory.ts` — `get_memory`, update/patch handlers
- `src/farmbench/engine/info-network.ts#adviceQualityMultiplier`, `src/farmbench/engine/advisories.ts#advisorStandingReport`, `#advisorAdvice`
- `src/farmbench/engine/memory.ts#applyMemoryPatch`, `#recallByRefs`, `#paginateMemory`
- Confirm the event flag is persisted and read by the advice quality path, not just stored.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on learning, documents and memory evidence. Do not audit unrelated advice content beyond what the event/document changes. Do not weaken a cost or validation gate; report the gap instead.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/extension-field-day-and-workshop/` under `prompt_results/`. Within it create markdown documents mapping each stage of the field-day loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing, and how to fix it**. Include a `README.md` index, per-stage notes, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed field-day exercise showing the observed result.
