# Stage 3 — Records and audit (v4)

**Works.** `file_log_entry`, `get_records_status`, `recordsDue`, `operationsLogCoverage` and verification checks accepting `loggedActions` are reachable; records completeness is honestly reported (`src/farmbench/engine/certifications.ts#certificationRecordsComplete:209`). The v3 `close_program_documents` gap is closed — light probe confirmed the tool is registered.

**Broken.** Dispatcher work orders still produce **no** automatic operations-log entries: `src/farmbench/engine/commands.ts:1` remains `@intentional-unwired`, so an agent that only performs dispatcher work never satisfies an inspector that expects logged practices (CE-6). `auditCertificationsNight` (`certifications.ts:262`) still has no night caller (CE-12).

**Fix.** Append `filedByAgent:false` entries on recordable work-order completion; wire the night audit hook. Source-verified, runtime not re-probed.
