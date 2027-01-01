# 12. Evidence

Fixture: fixed-seed `createRun({seed:'cli-audit-run'})` persisted via `openRunStore`/`finishRun` (scored), no live provider. Commands were run with the real CLI entrypoint against isolated `/tmp` paths.

```
archive-run /tmp/fb-cli/run
  exit=0  {"kind":"archive_run","runId":"cli-audit-run-id","entries":2,"rootHash":"2ab4b8e2..."}
verify-run /tmp/fb-cli/run
  exit=0  {"kind":"verify_run","ok":true,"archiveVerified":true,"ledgerRows":1,"eventRows":0,"snapshotFrames":1}
report /tmp/fb-cli/run
  exit=0  {"runId":"cli-audit-run-id","outcome":"completed","profitCents":-26614,"terminalNavCents":22151886,...}
replay /tmp/fb-cli/run --frames --limit 1
  exit=0  {"kind":"run_replay_frames","count":1,"frames":[{"index":0,"tick":0,"day":1,"phase":"morning",...}]}
timeline /tmp/fb-cli/run
  exit=0  {"kind":"run_timeline","timeline":[{"tick":0,...}],"transcriptWarning":"ENOENT..."}
verify-run /tmp/fb-cli/missing
  exit=1  "No run found."            (no directory/DB created)
replay /tmp/fb-cli/run --probe
  exit=2  "replay requires exactly one run directory"
replay /tmp/fb-cli/run --strict
  exit=2  "replay --strict requires --resume"
export-run /tmp/fb-cli/run /tmp/fb-cli/run.tar.gz
  exit=0  {"entries":2,"rootHash":"2ab4b8e2...","verification":{"manifestVerified":true,"archiveVerified":true,"roundTripDigest":"dfa3c4f4..."}}
verify-bundle /tmp/fb-cli/run.tar.gz
  exit=0  {"kind":"verify_bundle","ok":true,"files":2,"rootHash":"2ab4b8e2..."}
compare-archives /tmp/fb-cli/run.tar.gz /tmp/fb-cli/run.tar.gz
  exit=0  {"identical":true,"differences":[]}
import-run /tmp/fb-cli/run.tar.gz /tmp/fb-cli/imported
  exit=0  {"entries":2,"rootHash":"2ab4b8e2...","verification":{"manifestVerified":true,"archiveVerified":true,"roundTripDigest":"dfa3c4f4..."}}
verify-run /tmp/fb-cli/imported
  exit=0  {"ok":true,"archiveVerified":true}
verify-run /tmp/fb-cli/tamper   (extra.txt added)
  exit=1  "Run archive or state manifest verification failed."
export-run /tmp/fb-cli/tamper /tmp/fb-cli/tamper.tgz
  exit=1  "Run archive checksum verification failed."
```

## What works
- Round-trip digest equality (`dfa3c4f418c983d5465504bb42b02d34e45da0bd18a86d550f01395481a3c663`) across export and import.
- Read-only commands create no DB; tampered artifacts fail closed with exit 1; bad args exit 2.

## Gaps
- `--probe` unreachable; `compare-archives` exits 0 on differences; typed archive mismatch codes not surfaced.

## Fix
- See `findings-and-fixes.md`.

