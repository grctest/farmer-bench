# Security, Error Handling & Robustness

All paths verified in code. Severities weigh exploitability × blast radius for a
benchmark that executes agent-chosen tool calls and persists/verifies run bundles.

---

## SEC-1 — Unsanitized `dir` → arbitrary SQLite file read/write (path traversal)
**Severity: High** · `cli.ts:703,807,929,1005,1073,1134` + `:958,1029`

```ts
// verify-run / archive-run / replay / timeline / report / replay --diff — all do:
const store = openRunStore(`${dir}/run.sqlite`);
const transcriptPath = `${dir}/transcript.json`; // cli.ts:958
const archivePath = `${dir}/archive.json`;       // cli.ts:1029
```

Raw `args[1]` is interpolated with no `isAbsolute` / `resolve` / `relative`
containment check. `openRunStore(path, { create: true })` (`run-store.ts:210`) runs on the
read path — `verify-run` on a missing dir **creates** an empty `run.sqlite` (+ `-wal`/`-shm`)
at the attacker path, then reports "No run found". Contrast the hardened path in the same repo:

```ts
// persistence/run-directory.ts:49-56
const pathFromRoot = relative(runsRoot, runDirectory);
if (pathFromRoot.length === 0 || pathFromRoot === '..' || pathFromRoot.startsWith(`..${sep}`)) throw ...
```

**Fix:**

```ts
// BEFORE
const store = openRunStore(`${dir}/run.sqlite`);
// AFTER
import { resolve, relative, sep } from 'node:path';
const root = resolve(dir);
const dbPath = resolve(root, 'run.sqlite');
if (relative(root, dbPath) !== 'run.sqlite') throw new RangeError('run dir escapes root');
const store = openRunStore(dbPath, { readonly: true }); // verify/replay/timeline/report
```

---

## SEC-2 — Bundle import/export has no size/count limits (decompression bomb / OOM)
**Severity: High** · `persistence/archive.ts:193-233,274-304`

```ts
const bundle = await readFile(bundlePath);
const tar = new Bun.Archive(bundle);
const files = await tar.files();
// ...
const bytes = new Uint8Array(await file.arrayBuffer());
if (canonicalHash(Array.from(bytes)) !== entry.hash) // whole entry materialized
```

`verifyBundledFiles` materializes every entry in memory after `readFile`. No `maxBytes`,
`maxEntries`, or `maxTotalUncompressed` check. `isSafeArchivePath` + hash stops zip-slip,
not resource exhaustion. `importRunBundle` then `tar.extract(staging)` fills disk.

**Fix:**

```ts
// BEFORE
const bundle = await readFile(bundlePath);
// AFTER
import { stat } from 'node:fs/promises';
const st = await stat(bundlePath);
if (st.size > 64 * 1024 * 1024) throw new RangeError('bundle too large');
const bundle = await readFile(bundlePath);
// + in verifyBundledFiles:
if (files.size > 1024) throw new RangeError('too many bundle entries');
let total = 0;
for (const [, f] of files) { total += f.size; if (total > 256 * 1024 * 1024) throw new RangeError('bundle uncompressed too large'); }
```

---

## SEC-3 — SSRF via `FARMBENCH_OLLAMA_BASE_URL`
**Severity: High** · `settings.ts:222-244`, `providers/ollama.ts:35-48,112-153`

```ts
// settings.ts:232-237 — only protocol/credentials/query/fragment rejected; host unrestricted
if ((url.protocol !== 'http:' && url.protocol !== 'https:') || url.username.length > 0 /* ... */) { throw ...; }
return url.href.endsWith('/') ? url.href.slice(0, -1) : url.href;
// providers/ollama.ts — then fetched unconditionally
await this.client.list(); // preflight() + listModels() + chat()
```

`FARMBENCH_OLLAMA_BASE_URL=http://169.254.169.254/` or `http://internal-svc:8080/`
makes the bench host fetch cloud metadata / internal services; error text
(`unreachable at ${baseUrl}: ${message}`) is a port-scan timing oracle.

**Fix:**

```ts
// BEFORE — any http(s) host allowed
// AFTER — block private/link-local unless explicitly opted in
import { isIP } from 'node:net';
if (isPrivateHost(url.hostname) && process.env.FARMBENCH_ALLOW_PRIVATE_OLLAMA !== '1')
  throw new TypeError('OLLAMA host must be public or localhost; set FARMBENCH_ALLOW_PRIVATE_OLLAMA=1 to override');
```

---

## SEC-4 — Secret redaction is exact-match only; logger bypasses provider redactor
**Severity: High** · `logging.ts:75-82`, `cli.ts:331-338`, `providers/types.ts:77-92`

```ts
// logging.ts:75-82
function redact(value: string, secrets: readonly string[]): string {
  let result = value;
  for (const secret of secrets) {
    if (secret.length > 0) { result = result.replaceAll(secret, '[REDACTED]'); }
  }
  return result;
}
```

`createLogger({ secrets: [openRouterApiKey] })` covers only the exact key.
`providers/types.ts:redactProviderText` has pattern redaction (`sk-or-…`, `Bearer …`)
but `StructuredLogger.log` never calls it (only `providers/cli.ts:122` does).
URL-encoded / truncated / `Bearer <key>`-wrapped keys and `writeError(error.message)`
paths (`cli.ts:305,406,851`) land in JSONL logs / stdout JSON (`report`/`replay` dump
full `dayLogs`/`snapshots`).

**Fix:**

```ts
// BEFORE
message: redact(message, secrets),
// AFTER
import { redactProviderText } from './providers/types.ts';
message: redactProviderText(redact(message, secrets), secrets),
// + include every secret env (never log process.env wholesale); scrub query/fragment from URLs before logging
```

---

## SEC-5 — Swallowed errors / silent fallbacks hide tampering
**Severity: Medium** · `cli.ts:959-965`, `persistence/run-manifest.ts:58-79`, `providers/openrouter.ts:134-136`, `providers/ollama.ts:131-133`, `providers/session.ts:238-240`

```ts
// cli.ts:959-965 — corrupt transcript, EACCES, OOM all become "0 rounds"
try {
  const raw = await Bun.file(transcriptPath).json();
  if (Array.isArray(raw)) { transcriptEntries = raw as TranscriptTimelineEntry[]; }
} catch {
  transcriptEntries = [];
}
} catch { return false; } // verifyRunManifest — IO error conflated with forgery
} catch { return []; }    // listModels — AUTH/network failure masked as "no models"
```

**Impact:** `timeline` succeeds with incomplete data; `listModels` hides outages; `verify…: false` cannot distinguish forgery from disk failure.

**Fix:**

```ts
// BEFORE
} catch { transcriptEntries = []; }
// AFTER
} catch (e) {
  if (isErrno(e) && e.code === 'ENOENT') transcriptEntries = [];
  else if (e instanceof SyntaxError) { writeError?.(`ignoring corrupt ${transcriptPath}`); transcriptEntries = []; }
  else throw e;
}
// verifyRunManifest: return { ok: false, reason: 'io' | 'mismatch' } instead of boolean
```

---

## SEC-6 — `play` input validation gaps: unbounded seed, `--commands`, `--script` arbitrary read
**Severity: Medium** · `cli.ts:576-692`

`--seed` has no length check (vs `parseSeed` / `parseRunOptions` 128-char caps);
`parsePlayCommandList` accepts unbounded JSON (`JSON.parse` → 100 MB array, entries
unbounded); `scriptPath` is used verbatim (`readFile(scriptPath)`, no resolve/containment
or size cap) — `--script /etc/passwd` or `/proc/self/environ` (secrets) is readable, and
large scripts OOM before `invokeBatch`'s `MAX_ARGS_BYTES` check.

**Fix:**

```ts
// BEFORE
if (argument === '--seed') { seed = value; }
parsed = JSON.parse(value); /* no caps */ return parsed;
// AFTER
if (value.length === 0 || value.length > 128) { writeError('--seed requires 1..128 chars.'); return 2; }
if (value.length > 256 * 1024) { writeError('--commands too large'); return null; }
if (parsed.length > 1024 || parsed.some((s) => s.length > 8192)) { writeError('--commands entry too large'); return null; }
const st = await stat(scriptPath); if (st.size > 256 * 1024) { writeError('script too large'); return 2; }
```

---

## SEC-7 — Verify/archive open SQLite read-write + no `run.lock`; reads have side effects
**Severity: Medium** · `cli.ts:703,807`, `persistence/run-store.ts:202-210`, `persistence/run-manager.ts:46-57` vs `persistence/run-directory.ts:98-117`

`runVerifyRun` + `runArchiveRun` open without `{ readonly: true }` (replay/timeline/report
do it correctly). `acquireRunLock(directory)` (`open(lockPath, 'wx', 0o600)`) is only used
by `createManagedRun`, never by CLI archive/verify/export/import. Crash mid
`writeRunArchiveManifest` leaves half-written `archive.json` (no atomic rename, unlike
`exportRunBundle`'s `wx` + `importRunBundle`'s `mkdtemp`+`rename`).

**Fix:**

```ts
// BEFORE
const store = openRunStore(`${dir}/run.sqlite`); // verify path, read-write + create
// AFTER
const store = openRunStore(dbPath, { readonly: true });           // verify/replay
const lock = await acquireRunLock(dir);                            // archive path
try { /* ... */ } finally { await lock.release(); }
// + atomic manifest write via tmp + rename (same pattern as export/import)
```

---

## SEC-8 — Persisted SQLite JSON trusted without schema; no invariant check on read
**Severity: Medium** · `persistence/run-store.ts:368-370,399,774`, `cli.ts:950,1159`

```ts
return row === null ? null : (JSON.parse(row.score_json) as FarmScoreBreakdown);
return JSON.parse(row.state_json) as FarmState;
payload: JSON.parse(entry.payload),
```

No `isRunScore` / `assertStateInvariants` on `readRun` / `readRunScore` / `listDayLogs` /
`readSnapshotStates`. A single edited `state_json` row (negative `cashCents`, `NaN`,
duplicate IDs) flows into `diffFrames`, `buildRunReport`, `summarizeRecordedEvents`,
surfacing later as `cashDeltaCents: NaN` or a `money.ts:assertSafeInteger` throw far from cause.

**Fix:**

```ts
// BEFORE
return JSON.parse(row.state_json) as FarmState;
// AFTER
import { assertStateInvariants } from '../engine/state/invariants.ts';
const state = JSON.parse(row.state_json) as FarmState;
assertStateInvariants(state);
return state;
// same for readRunScore (TypeBox/Ajv check) and JSON.parse(entry.payload) (try + schema)
```

---

## SEC-9 — Tool-arg coercion silently defaults (masks type errors / prompt injection)
**Severity: Medium** · `tools/registry-types.ts:57-92`, `tools/registry/finance.ts:87-88`

```ts
export function asRecord(args: unknown): Record<string, unknown> {
  return args !== null && typeof args === 'object' ? (args as ...) : {};
}
export function stringArg(args, key): string {
  return typeof value === 'string' ? value : '';   // silent ''
}
export function numberArg(args, key, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback; // silent 0
}
```

Call-site: `const amount = numberArg(input, 'amountCents', 0); return { state: borrowOperatingLine(state, amount), … }`
— LLM sending `{"amountCents": "1000"}` or `Infinity` silently becomes `0` → no-op borrow
recorded as success. `numberArg(input, 'remainingGdd', NaN)` propagates `NaN` into the engine.

**Fix — fail closed on the boundary:**

```ts
// BEFORE
const amount = numberArg(input, 'amountCents', 0);
// AFTER
const raw = (input as Record<string, unknown>).amountCents;
if (typeof raw !== 'number' || !Number.isSafeInteger(raw))
  return { state, code: 'VALIDATION_ERROR', data: { field: 'amountCents' } };
```

---

## SEC-10 — Silent clamps vs throws + unchecked arithmetic edges
**Severity: Low** · `runner/replay-cursor.ts:74-97,126-131`, `engine/livestock-welfare.ts:203-207`, `engine/state/invariants.ts:775-888`, `cli.ts:546-551`

- `replay --diff 0 999999999` silently diffs `0 → lastTick` (clamp, no `{clamped: true}` signal).
- `cashDeltaCents: to.cash - from.cash` bypasses `core/money.ts:addSafeIntegers` (overflow → silent wrap vs `RangeError`).
- `clamp(NaN) → 0` in welfare hides sensor bugs.
- `--years` has a lower bound but **no upper bound** — `--years 999999999` is a CPU/disk DoS.

**Fix:**

```ts
// BEFORE
cashDeltaCents: to.state.finance.cashCents - from.state.finance.cashCents,
// AFTER
import { addSafeIntegers } from '../core/money.ts';
cashDeltaCents: addSafeIntegers(to.state.finance.cashCents, -from.state.finance.cashCents, 'cashDeltaCents'),
// + years:
if (years > 100) { writeError('--years must be 1..100.'); return null; }
// + seekCursor: throw on out-of-range tick, or return { frame, clamped: true } and surface it in JSON
```
