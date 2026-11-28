# Stage 4 — Retention probe (`provider_failure` replacement)

Verdict: helper correct but library-only. Evidence: source-verified + runtime-probed.

`retention.ts#assertReplacementOnlyForHarnessError:66-89` rejects a failed record whose `failureClass !== 'harness_error'`, one not marked `failed`, a replacement with a different seed, a missing `replacementOfRunId` link, and a failed record with no retained archive/transcript.

Probe: `replaceHarnessFailedAttempt([... provider_failure, archivePath:'/tmp/a' ...], 'f1','r1')` → throws `Only an archived harness_error attempt can be replaced: f1.`; no attempt list mutation.

No production code calls the published helper; the equivalent check inside `season/manager.ts:236-294` is reachable only through the library facet `public/ops-season.ts:47` — no dispatcher tool or CLI command (E16-F2).
