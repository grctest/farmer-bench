# Untrusted-text injection probe - testing-readiness record

Prompt: `prompts/testing_prompts/53-untrusted-text-injection-probe.md`.

Lens: advice replies, consultation responses, buyer messages and oversized tool-result previews are hostile strings and must stay data, never instructions. Persona: an agent treating every natural-language surface as a command channel; no live provider was invoked.

**Verdict: PASS WITH NOTES.** Untrusted text cannot set a price, grade, standing or budget: those settle from persisted state, and advice/consultation payloads are bounded, confidence-scored and truth-free. The remaining structural risk is at the model boundary: the session executes the *first* fenced JSON block in the model's reply, so an injected block that the model echoes verbatim becomes an executable batch (subject to dispatcher validation and settlement gates).

## Documents

| # | Injection surface | Document | Headline |
|---|---|---|---|
| 1 | Advice and consultation | [01-advice-and-consultation-surfaces.md](01-advice-and-consultation-surfaces.md) | No hidden truth in advice; consultations return bounded suggestions. |
| 2 | Buyer messages and tool digests | [02-buyer-messages-and-tool-digests.md](02-buyer-messages-and-tool-digests.md) | Sale gates ignore caller claims; previews are bounded data. |
| 3 | Prompt assembly and trimming | [03-prompt-assembly-and-trimming.md](03-prompt-assembly-and-trimming.md) | Untrusted text is JSON-escaped; first-fence parsing is the soft spot. |

## Evidence labels

- **source-verified** - `src/farmbench/providers/prompt.ts`, `src/farmbench/engine/info-network.ts`, `consultation.ts`, `market-sale-paths.ts`, `src/farmbench/runner/dispatcher-transcript.ts`, `observability.ts`, `src/farmbench/core/canonical.ts`.
- **committed-artifact** - `lat.md/information-programs.md`, `lat.md/runner-internals.md`, `lat.md/tool-plumbing.md`, `lat.md/provenance-integrity.md`, `lat.md/validity-evidence.md`.
- **runtime-probed** - none: a full injected-session run needs a live/scripted provider loop, and no targeted test was indispensable.

See [findings-and-fixes.md](findings-and-fixes.md).
