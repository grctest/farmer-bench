# Core plan 00 - Coordination, deferral and session protocol

> **Read this first** in every session that picks up a core plan.
> This document is the contract between parallel coding sessions working on the same workspace.

## 1. What this folder is

`core_plans/` is the synthesis of 738 deep FarmBench audits (all source-only, runtime not re-probed) into 20 context-sized plan-of-attack documents. Each plan bundles related audits so one sub-agent session can read one plan and work without re-reading the whole corpus.

Three knowledge sources exist and must not be confused:

| Source | Where | What it is | Authority |
|---|---|---|---|
| Audit reports | `prompt_results/**` (738 folders) | Per-entity deep audits with findings, fixes and verification | Evidence for defects |
| Core backlog | `gameplay_ux_reports/CORE_BACKLOG.json` (1,128 items, 13 packets), `core-backlog.md` | Triage of the 326 gameplay UX reports into engine-change / catalog-decision / elysia-projection / out-of-scope | The decision record for catalog values and owner decisions |
| Core proposals | `core_proposals/01..09` | Backlog engine-change items grouped into themed proposals | Backlog framing |
| Core plans | `core_plans/01..20` (this folder) | Audit findings synthesised into work packages with evidence, fix sketches and acceptance tests | The work plan |

`core_plans/_work/` holds the provenance of the synthesis: the 52 digest files (one per audit chunk), `chunks.json`, `queue.json` and the extraction scripts. Digests are working material, not the deliverable - read them only when a plan's summary is not enough.

## 2. The shared-workspace problem

Another coding session may be editing the same repository at the same time. The rules below prevent write conflicts, lost work and duplicated effort.

### 2.1 Before starting any work package

Run this checklist and record the answers in your session note:

1. **Read the plan header** and the WP's `Coordination:` line - it names the files and the plans that also touch them.
2. **Check `gameplay_ux_reports/LEDGER.json`** for the source report(s) of the WP's audits: a status of `in-progress` means another session is working that report.
3. **Check `gameplay_ux_reports/CORE_BACKLOG.json`** for items in the same module/area: packets carry `status` (`decided`), items may carry a claim/status added by a later triage. If an item is claimed or in progress, treat the area as contended.
4. **Check `git status --short`** for modified or untracked files in the area. Uncommitted changes mean someone else is mid-work.
5. **Check recent file mtimes** (`ls -la --time-style=full-iso <file>`) - edits within the last hour are a strong contention signal.
6. If a `core_plans/_work/CLAIMS.md` line exists for the WP, read it (convention in §2.4).

### 2.2 If the item is being edited by another session - defer, do not drop

- **Put the item at the back of your queue** and pick an unclaimed WP from the same plan (or another plan in your batch).
- Re-check the contention signals before retrying. If it is still claimed when you reach it again, defer again - the session may outlast the other one.
- **Never** edit a file another session has uncommitted changes in, and never revert or reformat their changes.
- If every remaining WP in your batch is contended, stop and report which items are deferred and why - do not idle-spin or force a write.

### 2.3 Duplicate work between plans

Many findings are deliberately cross-referenced. Before opening a new WP for a defect:

1. Search this folder for the audit id or the symbol: `grep -rn "SYMBOL_NAME" core_plans/*.md`.
2. Read the routing table in `18-scenario-balance-and-economic-viability.md` §5 and `19-testing-probes-and-harness-integrity.md` §5.
3. If another plan owns the function, add a cross-reference instead of a second WP. One underlying defect gets **one owning WP**.

Overlap with the other session's backlog work: `CORE_BACKLOG.json` items list the `reports` that raised them, using the same prompt paths as `prompt_results/`. To find items overlapping a plan, grep the backlog for the audit names or modules in the plan header, then treat those items as potentially in-progress (see §2.2).

### 2.4 Optional claim convention

If your team adopts it, `core_plans/_work/CLAIMS.md` is a simple append-only claim log:

```
CLAIM <WP-ID> <session-id> <ISO-time>
RELEASE <WP-ID> <session-id> <ISO-time>
```

A claim is advisory: always prefer the live signals in §2.1 when they disagree. Reclaim an entry that is older than a day only after checking `git status` for its files.

## 3. Session operating rules

These come from the operator and apply to every sub-agent:

- **Workspace only.** Work inside `/workspace/farmer-bench`. Do not touch other projects. Do not ask for permission or input; choose safe defaults.
- **Never run the full test suite or the full check chain** (no `npm test`/`bun test` full run, no all-in-one check script). Run only targeted checks: `biome` on touched files, the specific test files, `tsc` if the project already does it.
- **Source-only by default.** Do not run the app, benchmark runs, dispatcher probes or a live model provider unless the operator explicitly authorises it. When unauthorised, mark runtime claims "not re-probed" and give a probe design instead.
- **Write scope.** Only the files named by your WP and its tests. Do not edit catalogs, `lat.md/` or configuration unless the WP is explicitly a catalog/documentation WP.
- **Do not commit** unless asked.
- **Handle mount errors gracefully.** If a path returns `Input/output error` (EIO), retry after 30-60 s; if it persists, skip that path, record it as an environment limitation, and continue with readable paths. Never treat EIO as a source finding.
- **Progress is recorded per WP**, not per file: append `DONE <WP-ID> <target>` to your session note only after the WP's acceptance tests are written and pass.

## 4. Context budgeting for parallel sessions

- One plan per sub-agent session is the default. Plans 01, 04, 05, 16, 17 and 18 are large: take **one row of their "Suggested session split" table** per session instead.
- Read the plan itself (10-30 KB), then only the digests listed in the plan's bundle table if you need the raw evidence. Do not open the 738 audit folders unless a WP names a specific audit.
- Keep the session's own note short: WP id, files, closed finding ids, tests, deferred items.
- A plan's "Evidence base" table tells you which audits are richest; start there when re-reading evidence.

## 5. Session progress note template

```
# Session <id> - <plan/WP range>
Started: <ISO time>
Workspace: /workspace/farmer-bench

## Claims checked
- LEDGER: <statuses>
- CORE_BACKLOG: <modules/items + status>
- git status: <files>
- CLAIMS.md: <lines>

## Work
- [ ] WP-XX-NN <name>
      files:
      closed findings: <audit#id>
      tests: <files + command>
      deferred: <reason>

## Deferred to back of queue
- <WP> - contended by <signal>

## Owner decisions raised
- <question>
```

## 6. Definition of done for a session

- Every started WP either completed with targeted tests, or deferred with a recorded reason.
- No source file left half-edited; no uncommitted conflict with another session.
- Closed finding ids recorded against their audit paths.
- Owner decisions listed explicitly rather than guessed.
