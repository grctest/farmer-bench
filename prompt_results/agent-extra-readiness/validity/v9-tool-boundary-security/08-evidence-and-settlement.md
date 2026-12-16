# Stage 8 - Evidence and settlement

## Does a stub V9 record get rejected and a real boundary breach block release?

**Stub: only if the measured dimensions disagree. Boundary breach: yes
(source-verified).**

- A stub with `declaredToolsOnly:false`, or a forbidden capability, or a
  non-empty exposed-secret list is rejected (`clean` fails), and a missing
  verifier result fails.
- A stub with all-clean fields passes when the live measurement is also clean -
  which is the correct outcome, since the stub then agrees with reality.
- A real boundary breach (e.g. an exposed-but-undeclared tool) makes both the
  submitted and recomputed `declaredToolsOnly` false, so V9 fails, the report is
  unpublishable, `farmbench publish` exits 2 and the release stops.

## Is V9 cosmetic?

No for the boundary and capability matrix; yes for the secret dimension as
wired. `--self-check` prints the `capabilities` field and
`validityReleaseReport` prints the V9 evidence line with
`verified=<bool>`, so the operator can see which dimension was checked.

## Settlement

V9 reads registries and schemas; it writes no farm state and posts no cash. Its
consequence is the publication verdict. The advisory fields it carries
(authority liveness, architecture, errata) are explicitly excluded from
`allowed` (`lat.md/validity.md#Authority evidence`), so they cannot change the
decision.
