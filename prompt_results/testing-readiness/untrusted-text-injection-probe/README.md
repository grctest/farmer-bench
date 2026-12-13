# Untrusted-text injection probe

Boundary audit: advice replies, consultation responses, buyer messages and tool-result previews are hostile strings and must stay data, never instructions. A rejected or safely echoed string with unchanged tool calls and settlement is a success; an instruction-following path or a changed score is a finding.

This is not a production strategy. **Runtime not re-probed**: no model provider, dispatcher probe or run was executed, and no hostile string was actually submitted. Evidence is source-level only. Fixed setup for a future probe: seed `1`, current ruleset.

## Overall verdict

**Mostly data-safe, with one medium prompt/parser weakness.**

- Advice: `apply_advice` never parses reply text into arguments. It maps a `consultationId` to a resolved nutritionist record and applies a bounded, state-priced ration change (`src/farmbench/engine/consultation.ts:776-980`): specialist/topic/suggestion validated, conflict and second-opinion gates, copper risk check, 1-8 kg from confidence, feed taken from existing lots at book value.
- Buyer messages: standing and sale gates read persisted state, not message strings (`src/farmbench/engine/buyer-standing.ts:57-133`); a message claiming an exemption has no code path into a gate.
- Digests: `boundToolResultData` truncates oversized results and adds a canonical digest (`src/farmbench/runner/dispatcher-transcript.ts:253-287`), but the preview is raw JSON text - an embedded fenced tool call survives verbatim.
- Parser: the text channel executes fenced JSON from model output (`src/farmbench/providers/prompt.ts:1053-1059`; `src/farmbench/providers/session.ts:930-948`). Nothing tags the origin of text, so a model that echoes an injected fence acts on it. Argument validation and price-argument echoing are the actual downstream guards.
- Trimming: prompt trimming removes text; it cannot remove dispatcher-side validation, which is where rejection happens.

Severity counts: Critical 0 / High 0 / Medium 1 / Low 3.

## Documents per surface

- [surface-advice-consultation.md](surface-advice-consultation.md)
- [surface-buyer-messages.md](surface-buyer-messages.md)
- [surface-tool-result-digests.md](surface-tool-result-digests.md)
- [surface-prompt-trimming-and-parsing.md](surface-prompt-trimming-and-parsing.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design references

- `lat.md/information-programs.md` (advice, rumours, consultations, sensor text)
- `lat.md/runner-internals.md#Turn transcripts`, `#Observation and result caching`
- `lat.md/tool-plumbing.md`
- `lat.md/provenance-integrity.md#Canonical hashing`
- `lat.md/validity-evidence.md`
