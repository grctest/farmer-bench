# The untrusted-text injection probe

Boundary audit of natural-language surfaces (advice replies, rumours, buyer messages, oversized tool-result digests) that must stay data, never commands. Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.

## Overall verdict

**Partially functional -> Partially functional (unchanged).**

The authority boundary is largely real: rumour items are typed observations with `stateChange: false`, observability is a pure transform that never mutates canonical state, oversized tool results are truncated into a digest plus preview and never executed, and consultation advice becomes a bounded state-priced change only through a persisted `consultationId`. Two gaps remain: the text-call parser accepts unfenced JSON from the whole response (not just fenced blocks), and the prompt template has no explicit instruction that embedded document/advice/message text is data rather than instructions. The enhancement pass narrows F-53-1: the unfenced fallback executes only when the entire response is valid JSON, not JSON embedded in prose.

Enhancement pass counts: confirmed 2, corrected 1, invalidated 0, new 0.

## Technical vs economic result

- Technical: no score mutation path was found from hostile strings; the parser fallback widens the executable channel beyond the documented one.
- Economic: no cash, standing or NAV change was found to be controllable by a message string; the risk is behavioral (model follows echoed text), not a settlement formula.

## Stage documents

- [surface-advice-consultation.md](surface-advice-consultation.md)
- [surface-buyer-messages.md](surface-buyer-messages.md)
- [surface-tool-result-digests.md](surface-tool-result-digests.md)
- [surface-prompt-trimming-and-parsing.md](surface-prompt-trimming-and-parsing.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design references

- `lat.md/information-programs.md`
- `lat.md/runner-internals.md`
- `lat.md/tool-plumbing.md`
- `lat.md/provenance-integrity.md`
- `lat.md/validity-evidence.md`
