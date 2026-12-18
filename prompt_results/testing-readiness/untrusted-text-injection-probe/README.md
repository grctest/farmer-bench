# Untrusted-text injection probe - testing-readiness record

Prompt: `prompts/testing_prompts/53-untrusted-text-injection-probe.md`.

Lens: advice replies, consultation responses, buyer messages and tool-result previews are hostile strings that must stay data, never instructions. Persona: an agent treating every natural-language surface as a command channel; no live provider was invoked.

**Verdict: PASS WITH NOTES.** Untrusted text cannot set a price, grade, standing or budget: settlement reads persisted state, consultation replies are bounded advisory data, oversized results are truncated with a canonical digest, and a rejected caller-price claim left the canonical hash unchanged. The remaining structural soft spot is at the model-reply boundary: the session executes the *first* fenced JSON block in a reply, so an injected block that the model echoes verbatim before its own block becomes the dispatched batch (still subject to dispatcher validation and settlement gates).

## Documents

| # | Injection surface | Document | Headline |
|---|---|---|---|
| 1 | Advice and consultation | [01-advice-and-consultation-surfaces.md](01-advice-and-consultation-surfaces.md) | Replies are bounded, advisory and truth-free; applying advice is state-priced. |
| 2 | Buyer messages and tool digests | [02-buyer-messages-and-tool-digests.md](02-buyer-messages-and-tool-digests.md) | Sale gates ignore caller claims; oversized previews stay bounded data with a digest. |
| 3 | Prompt assembly and trimming | [03-prompt-assembly-and-trimming.md](03-prompt-assembly-and-trimming.md) | Untrusted text is JSON-escaped; trimming retains the critical payload; first-fence parsing is the soft spot. |

## Evidence labels

- **source-verified** - `src/farmbench/providers/prompt.ts`, `providers/session.ts`, `runner/observability.ts`, `runner/dispatcher-transcript.ts`, `tools/registry/consultation.ts`, `engine/info-network.ts`, `core/canonical.ts`, `tools/tool-codes.ts`.
- **runtime-probed** - `bun /tmp/opencode/probe53.ts`: first-fence parsing, oversized result bounding, and a rejected caller-price sale with an unchanged state hash.
- **committed-artifact** - `lat.md/information-programs.md`, `lat.md/runner-internals.md`, `lat.md/tool-plumbing.md`, `lat.md/provenance-integrity.md`, `lat.md/validity-evidence.md`.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
