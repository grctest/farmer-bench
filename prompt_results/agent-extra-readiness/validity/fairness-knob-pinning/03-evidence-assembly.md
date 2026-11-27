# Stage 3 — Evidence assembly

**Verdict: FAIL.** The fairness evidence record is supplied by an operator; the automated collector does not derive it from a season.

**Doc intent.** `lat.md/validity-evidence.md#Automated evidence assembly`: "auto-fills the deterministic V6/V7/V9 sections … externally derived V1–V5 and V8 remain opt-in so missing evidence still fails closed."

**Source-verified.** `buildValidityEvidence` (`src/farmbench/validity/evidence.ts:58-78`) maps only supplied inputs; `collectAutomatedValidityEvidence` (`:98+`) omits V1. The CLI `--collect` path merges a `--base` evidence file (`scripts/validity-gates.ts:360-385`). `evaluatePublicationGate` builds evidence from an `--evidence` JSON file (`publish-gate.ts:30-43`). `assertFairnessSettings` (`disclosure.ts:122`) would pin the settings but has no live caller (F-02-02).

**Runtime-probed.** A complete evidence object was hand-built for the probe; no run artifact produced it. This is a source-verified absence, not a timing issue.

**Agent impact.** Stage 3 of the user loop ("is each fairness-relevant knob backed by a pinned evidence section?") returns "no" for an agent playing the season — none are backed automatically.

**Fix.** Derive the record in the collector (F-02-01) and call `assertFairnessSettings` there (F-02-02).
