# Re-run rules (overnight batch)

- Workspace: /workspace/farmer-bench only. Do not touch other projects.
- Never ask for permissions or input; choose safe defaults autonomously.
- Never run the full test suite or full check chain (no npm test / bun test / vitest / check-all / lat check chain). Source-only audits: do not run the app, dispatcher probes, or any live model provider. Mark runtime behavior "not re-probed".
- Do not modify source, tests, catalogs, configuration or lat.md/. Write only inside each prompt's target folder under prompt_results/ (and completed.log in this folder).
- The target folder may hold an older run: replace its contents with the fresh audit.
- After each prompt: append `DONE <target>` to prompt_results/_rerun/completed.log.

## Mount resilience (added after host I/O outage)
- If the workspace mount returns Input/output error (EIO) on a path, retry after 30-60s.
- If it persists, skip that path, record it in verification.md as an environment limitation, and continue with readable paths. Never abort the whole batch or fabricate evidence.
- Never treat EIO as a source finding.
