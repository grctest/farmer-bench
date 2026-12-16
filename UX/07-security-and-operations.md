# Security and operations

The dashboard is local-first, but "local" is not a security boundary. A browser on the same machine can be tricked by a malicious website, another local process can connect to the port, and a run bundle can contain hostile data. This document defines the controls and operational behavior.

## 1. Threat model

| Threat | Example | Impact | Control |
|---|---|---|---|
| DNS rebinding | A website resolves its own domain to 127.0.0.1 and posts to the dashboard | State mutation, data exfiltration | Host and Origin checks; no CORS; JWT token option |
| CSRF | A page submits a form to the local server | Start jobs, change sessions | Require JSON content type and same-origin `Origin` for mutations |
| Local snooping | Another user on the machine reads the port | Read run data and seeds | Loopback bind by default; optional JWT auth; OS file permissions |
| Path traversal | `runId=../../.ssh` in a URL | Read or write outside the data directory | Identity-based paths via `runDirectoryPath` plus containment check |
| Command injection | A model name containing `; rm -rf` is passed to a shell | Arbitrary execution | argv arrays, no shell, closed job kinds, validated fields |
| Secret leakage | API key in a response, log, or export | Provider account compromise | Never serialize keys; redact logs; public projections |
| Seed leakage | Seed in a public human board | Benchmark contamination | Existing disclosure helpers; local-only manifests |
| Prompt injection | Model output rendered as HTML | XSS in the dashboard | Render as text; no `dangerouslySetInnerHTML`; sanitize markdown |
| Resource exhaustion | Thousands of SSE clients or jobs | Server denial of service | Caps, bounded queues, body limits |
| Malicious run bundle | Imported archive with huge or crafted JSON | Crash or path abuse | Validate on import; size caps; read-only errors |

## 2. Binding and authentication

Flags:

```text
farmbench serve [--port <n>] [--host <addr>] [--data-dir <path>] [--token <value>] [--token-ttl <hours>] [--session-idle <hours>] [--secure-cookies] [--no-open] [--api-only] [--dev]
```

Defaults:

- `--host 127.0.0.1`
- `--port 4310`
- no token
- exchange-token lifetime 168 hours
- dashboard session idle timeout 168 hours
- cookies are not marked `Secure` unless `--secure-cookies` is passed
- the browser opens unless `--no-open` or `--api-only` is passed

Rules:

- Binding to a non-loopback address requires an explicit `--token`. The server refuses to bind `0.0.0.0` without a token.
- When a token is configured, every `/api` request except `/api/health` requires either `Authorization: Bearer <jwt>` or the `farmbench_operator` session cookie. Static assets may remain public because they contain no data.
- `@elysia/jwt` (backed by `jose`) signs and verifies the exchange JWT with the operator-supplied `--token` secret; claims include `sub`, `scope`, `iat`, and `exp`. No hand-rolled HMAC or base64 parsing.
- The raw `--token` secret is never written to logs or sent to the browser. When the browser is opened automatically, the startup message prints a URL with the signed JWT in the fragment; the fragment is not sent to the server by the browser. The client exchanges it once at `POST /api/auth/session`, strips it from the URL, and keeps it only in memory until the exchange settles. Nothing is written to sessionStorage or localStorage. The server returns an opaque `farmbench_operator` cookie with `HttpOnly`, `SameSite=Strict`, and `Path=/`.
- The one-time exchange JWT is signed by `@elysia/jwt`/`jose` with `sub`, `scope`, `iat`, and `exp`. The cookie session is an independent 256-bit random id; the server stores only its SHA-256 hash and slides a seven-day idle timeout on each authenticated request. Sessions are revocable through `DELETE /api/auth/session` and do not survive a server restart.
- Invalid, expired, or wrongly scoped JWTs and unknown session ids return `401`; an invalid session cookie is also cleared.
- `GET /api/health` is unauthenticated but returns no farm data.

Host validation:

- Allowed hosts: `127.0.0.1:<port>`, `localhost:<port>`, `[::1]:<port>`.
- If `--host` is a specific non-loopback address, that host is allowed too.
- A request with a different `Host` is rejected with `403`.

Origin validation for mutations:

- `Origin` must be absent or exactly `http://<allowed-host>:<port>`.
- `Sec-Fetch-Site`, when present, must be `same-origin` or `none`.
- No `Access-Control-Allow-Origin` header is ever sent.

## 3. Headers and content policy

```text
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Cross-Origin-Resource-Policy: same-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

No inline script is used. Astro emits external island and asset files. Inline styles are allowed only through CSS classes, not `style` attributes with user data.

## 4. Request validation

Every endpoint:

1. Checks method and path against the route table.
2. Checks Host and, for mutations, Origin.
3. Verifies the bearer JWT with `@elysia/jwt` if auth is configured.
4. Checks `Content-Type` for bodies.
5. Enforces a 1 MB body limit while streaming; aborts early.
6. Parses JSON once.
7. Validates with the TypeBox schema for that endpoint.
8. Rejects unknown fields.
9. Applies endpoint-specific limits.

Validation errors return `400 BAD_REQUEST` with a safe message and field paths. They never echo the full request body.

## 5. Path safety

The client never supplies a filesystem path. It supplies:

- a `runRef` identity;
- a season id;
- a session or job id;
- a data directory only through server configuration, not per request.

Resolution:

```ts
const directory = runDirectoryPath(dataDir, identity);
const root = resolve(dataDir);
const resolved = resolve(directory);
if (resolved !== directory || !resolved.startsWith(`${root}${sep}`)) {
  throw new ForbiddenError();
}
```

Additional checks:

- Reject identities with empty segments, separators, control characters, or length over the storage limit.
- Resolve symlinks with `realpath` before reading, and verify the real path stays under the data directory.
- Season ids are validated, then joined with a fixed manifest path helper, never concatenated by the route handler.
- Session and job ids are looked up in registries; unknown ids are `404`.

## 6. Job spawning

Job kinds are a closed union. The server builds argv itself:

```ts
const argv = ['bun', cliEntry, 'season', '--provider', provider, '--model', ...models];
```

Rules:

- No shell, no `exec`, no string concatenation into a command line.
- Every value is validated by type, length, and allowed characters before argv construction.
- Provider and model values come from typed enums or bounded strings.
- The child working directory is the repository root or the server's current directory; it is never client-controlled.
- Environment: inherit the server environment minus nothing? Prefer an explicit allowlist: `PATH`, `HOME`, `TMPDIR`, `FARMBENCH_*`, `OPENROUTER_API_KEY`, `OPENCODE_API_KEY`, `OLLAMA_*`, locale. Do not pass unrelated secrets.
- stdout and stderr are captured with a maximum ring buffer (default 2 MB per job, 5000 lines).
- Cancellation sends `SIGTERM` to the child, waits 5 seconds, then `SIGKILL`.
- Exit codes are recorded; a non-zero exit is `failed` unless cancellation was requested.
- Jobs are capped (default 2 concurrent). A queue of pending jobs is capped (default 8).

## 7. Secrets

- `FarmBenchSettings.openRouterApiKey` and `opencodeApiKey` are never included in an API response.
- `/api/config` exposes only `{ configured, masked, source }` per provider; `masked` keeps the last four characters.
- Dashboard-managed keys are stored server-side in `provider-keys.json` in the data directory with mode `0600`. Environment variables seed the store, and an explicit deletion suppresses a stale environment value across restarts.
- `PUT` and `DELETE /api/config/provider-keys/:provider` are the only key mutation endpoints. They require JSON and pass the same host/origin checks as other writes.
- Logs use `createLogger` with the keys in the live secrets list, which replaces them with `[REDACTED]`.
- Child process `argvSummary` is redacted; seeds are hidden in public views.
- Child processes receive keys from the server's provider-key store through the environment allowlist, not directly from the browser.
- Error messages from provider SDKs are redacted with `redactProviderText` before reaching the client.
- The browser never stores a key; localStorage contains display preferences only.
- The operator token is exchanged for an HttpOnly `SameSite=Strict` cookie. The server keeps only a hash of the opaque session id, never returns it from the API, and revokes it on logout.

## 8. Rendering untrusted content

Model output, tool descriptions, run ids, and manifest strings can contain hostile text.

- Render with React text nodes or Astro expressions, never `dangerouslySetInnerHTML` or `set:html` on untrusted data.
- If markdown is rendered, use a sanitizer with a strict allowlist and no raw HTML.
- Links in model output are not auto-followed; if a link is rendered, show the destination and restrict to `http(s)`.
- Logs are plain text in a `<pre>`.
- Tooltips and titles are text.

## 9. Resource limits

| Resource | Default cap | Behavior on exceed |
|---|---|---|
| Request body | 1 MB | `413` |
| Concurrent AI jobs | 2 | `429 JOB_LIMIT` |
| Queued jobs | 8 | `429 JOB_LIMIT` |
| Human sessions | 4 | `429 SESSION_LIMIT` |
| Sessions per run | 1 | `409 CONFLICT` |
| SSE clients | 32 | `429` |
| SSE queue per client | 1000 events or 2 MB | Disconnect |
| Log ring per job | 2 MB / 5000 lines | Drop oldest |
| Replay page | 500 frames | `400` |
| Transcript page | 200 entries | `400` |
| Tool schema cache | one catalog hash | Replaced on catalog change |
| Session idle time | no automatic stop | Shown as idle; operator decides |
| Job runtime | no automatic kill | Operator can cancel |

## 10. Logging and audit

Server logs are JSONL through the existing logger:

```json
{"level":"info","msg":"api_request","method":"POST","path":"/api/jobs","status":202,"requestId":"req_01","durationMs":4}
```

Rules:

- Log method, path, status, duration, and request id.
- Do not log bodies, tokens, keys, seeds, or full tool arguments.
- Job logs are kept in memory and discarded after the server exits; durable evidence lives in the run directory.
- Security rejections (bad Host, bad Origin, bad token, traversal attempt) log at `warn` with the request id and remote address.

## 11. Startup and shutdown

Startup order:

1. Parse flags.
2. Load settings (may throw with a clear message).
3. Resolve the data directory and verify it exists or can be created with the right permissions.
4. Load the catalog bundle (or lazily on first request; startup is preferred to fail early).
5. Verify `src/_astro/dist/index.html` unless `--api-only`.
6. Bind the port. If in use, exit with `port in use: <port>`.
7. Print the local URL.
8. Recover resumable sessions.
9. Open the browser if requested.

Shutdown on `SIGINT`/`SIGTERM`:

1. Stop accepting new requests.
2. Abort human sessions and commit the last phase where possible.
3. Send `SIGTERM` to children; wait up to 5 seconds; then `SIGKILL`.
4. Close SSE streams with `stream_closed`.
5. Close stores and release locks.
6. Exit `0`.

A second signal forces immediate exit.

## 12. Failure modes

| Failure | Behavior |
|---|---|
| Port in use | Exit with a clear message and a `--port` hint |
| Web build missing | Exit unless `--api-only` |
| Data directory unwritable | Exit with the path and permission error |
| Catalog invalid | Exit with validation details |
| Run store schema old | API returns `STORE_SCHEMA` for that run; others still work |
| Run locked | API returns `RUN_BUSY` with the lock owner summary |
| Corrupt manifest | API returns `RUN_INVALID`; the run remains listed with an error badge |
| Browser disconnects | Session stays pending; no state change |
| Provider down in copilot | Turn falls back to manual editing |
| Child crash | Job `failed`; logs retained; run list rescanned |
| Disk full | Mutation returns `INTERNAL` with a safe message; the server keeps running |

## 13. Operator documentation

`farmbench serve --help` must include:

- the default URL and port;
- the token option and when it is required;
- the data directory and how it is resolved;
- the `--api-only` and `--dev` flags;
- a warning that non-loopback binding exposes farm data and seeds;
- a pointer to the dashboard docs.

## 14. Security test checklist

- [ ] Cross-origin POST is rejected.
- [ ] Wrong Host header is rejected.
- [ ] Missing token is rejected when configured.
- [ ] Traversal identities are rejected for `..`, `/`, `%2F`, null bytes, and overlong segments.
- [ ] Symlinked run directory outside the data dir is rejected.
- [ ] Oversized body returns `413`.
- [ ] Wrong content type returns `415`.
- [ ] Unknown job kind and unknown fields are rejected.
- [ ] Model names with shell metacharacters never reach a shell.
- [ ] API responses never contain the configured key.
- [ ] Logs redact the key and seed.
- [ ] Public export strips the seed.
- [ ] Model output containing `<script>` renders as text.
- [ ] SSE caps disconnect slow clients.
- [ ] Shutdown releases run locks.
