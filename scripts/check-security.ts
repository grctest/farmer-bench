/** Audits the locked dependency graph, secret exposure, and log redaction. */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createLogger } from '../src/farmbench/logging.ts';
import {
  assertCapabilitiesDenied,
  measureLiveToolBoundary,
} from '../src/farmbench/validity/capabilities.ts';

export type SecuritySeverity = 'high' | 'medium' | 'low';

export interface SecurityFinding {
  readonly id: string;
  readonly severity: SecuritySeverity;
  readonly message: string;
}

export interface SecurityAudit {
  readonly ok: boolean;
  readonly scannedFiles: number;
  readonly dependencyCount: number;
  readonly findings: readonly SecurityFinding[];
}

const SECRET_PATTERNS: readonly {
  readonly id: string;
  readonly pattern: RegExp;
}[] = [
  { id: 'openrouter-key', pattern: /sk-or-v1-[A-Za-z0-9_-]{16,}/ },
  { id: 'anthropic-key', pattern: /sk-ant-[A-Za-z0-9_-]{16,}/ },
  { id: 'github-token', pattern: /ghp_[A-Za-z0-9]{20,}/ },
  { id: 'aws-access-key', pattern: /AKIA[0-9A-Z]{16}/ },
  {
    id: 'private-key',
    pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  },
  {
    id: 'assigned-openrouter-key',
    pattern: /OPENROUTER_API_KEY\s*=\s*['"]?[A-Za-z0-9_-]{16,}/,
  },
];

const SCAN_DIRECTORIES = ['src', 'scripts', 'tests', 'docs'] as const;
const SKIP_PREFIXES = ['docs/api/'] as const;

/** Runs the complete M11-04 security audit against a repository root. */
export async function auditSecurity(
  root = process.cwd(),
): Promise<SecurityAudit> {
  const findings: SecurityFinding[] = [];
  let scannedFiles = 0;
  for (const directory of SCAN_DIRECTORIES) {
    for await (const path of new Bun.Glob('**/*').scan({
      cwd: join(root, directory),
      onlyFiles: true,
    })) {
      const relativePath = `${directory}/${path}`;
      // Vendored dependency trees are never committed; their bundled
      // certificates, type globals and README examples are not farm secrets.
      if (
        relativePath.includes('node_modules/') ||
        SKIP_PREFIXES.some((prefix) => relativePath.startsWith(prefix))
      ) {
        continue;
      }
      if (!/\.(?:ts|json|md|txt|env|yml|yaml)$/i.test(relativePath)) continue;
      const text = await Bun.file(join(root, relativePath)).text();
      scannedFiles += 1;
      for (const secret of SECRET_PATTERNS) {
        if (secret.pattern.test(text)) {
          findings.push({
            id: `${secret.id}:${relativePath}`,
            severity: 'high',
            message: `Potential ${secret.id} committed in ${relativePath}`,
          });
        }
      }
    }
  }

  const lock = await readJson(join(root, 'bun.lock'));
  const packageJson = await readJson(join(root, 'package.json'));
  const dependencyCount = auditLockfile(lock, packageJson, findings);
  auditDependencyPins(packageJson, findings);
  auditRedaction(findings);
  // The V9 capability probes and declared tool allowlist run on every
  // pre-release security audit: a reachable forbidden capability or an
  // exposed tool outside the committed allowlist is a high finding here, not
  // only inside the collection report.
  try {
    assertCapabilitiesDenied();
  } catch (error) {
    findings.push({
      id: 'v9-capability-boundary',
      severity: 'high',
      message: error instanceof Error ? error.message : String(error),
    });
  }
  const boundary = measureLiveToolBoundary();
  if (!boundary.declaredToolsOnly) {
    findings.push({
      id: 'v9-tool-allowlist-drift',
      severity: 'high',
      message: `exposed tools outside the committed allowlist: undeclared=[${boundary.undeclared.join(', ')}] missing=[${boundary.missing.join(', ')}]`,
    });
  }

  findings.sort((left, right) =>
    left.id < right.id ? -1 : left.id > right.id ? 1 : 0,
  );
  return {
    ok: findings.every((finding) => finding.severity !== 'high'),
    scannedFiles,
    dependencyCount,
    findings,
  };
}

/** Read json. */
async function readJson(path: string): Promise<Record<string, unknown>> {
  const parsed: unknown = Bun.JSONC.parse(await readFile(path, 'utf8'));
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new TypeError(`Expected a JSON object: ${path}`);
  }
  return parsed as Record<string, unknown>;
}

/** Audit lockfile. */
function auditLockfile(
  lock: Record<string, unknown>,
  packageJson: Record<string, unknown>,
  findings: SecurityFinding[],
): number {
  if (lock['lockfileVersion'] !== 1) {
    findings.push({
      id: 'lockfile-version',
      severity: 'high',
      message: 'bun.lock must use lockfileVersion 1',
    });
  }
  const packages = asRecord(lock['packages']);
  const names = Object.keys(packages);
  if (names.length === 0) {
    findings.push({
      id: 'lockfile-empty',
      severity: 'high',
      message: 'bun.lock contains no locked packages',
    });
  }
  for (const name of names) {
    const entry = packages[name];
    if (!Array.isArray(entry) || typeof entry[0] !== 'string') {
      findings.push({
        id: `lockfile-shape:${name}`,
        severity: 'high',
        message: `Locked package ${name} has no resolved version`,
      });
      continue;
    }
    const integrity = entry[entry.length - 1];
    if (typeof integrity !== 'string' || !integrity.startsWith('sha512-')) {
      findings.push({
        id: `lockfile-integrity:${name}`,
        severity: 'medium',
        message: `Locked package ${name} has no sha512 integrity record`,
      });
    }
    const metadata = asRecord(entry[2]);
    const transitive = {
      ...asRecord(metadata['dependencies']),
      ...asRecord(metadata['optionalDependencies']),
    };
    for (const dependency of Object.keys(transitive)) {
      if (!Object.hasOwn(packages, dependency)) {
        findings.push({
          id: `lockfile-transitive:${name}:${dependency}`,
          severity: 'medium',
          message: `Transitive dependency ${dependency} of ${name} is not locked`,
        });
      }
    }
  }
  const workspace = asRecord(asRecord(lock['workspaces'])['']);
  const direct = {
    ...asRecord(workspace['dependencies']),
    ...asRecord(workspace['devDependencies']),
  };
  let dependencyCount = 0;
  for (const name of Object.keys(direct)) {
    dependencyCount += 1;
    if (!Object.hasOwn(packages, name)) {
      findings.push({
        id: `lockfile-missing:${name}`,
        severity: 'high',
        message: `Direct dependency ${name} is missing from bun.lock`,
      });
    }
  }
  const packageDeps = {
    ...asRecord(packageJson['dependencies']),
    ...asRecord(packageJson['devDependencies']),
  };
  if (Object.keys(packageDeps).length !== dependencyCount) {
    findings.push({
      id: 'lockfile-workspace-drift',
      severity: 'high',
      message: 'package.json and bun.lock direct dependencies differ',
    });
  }
  return dependencyCount;
}

/** Audit dependency pins. */
function auditDependencyPins(
  packageJson: Record<string, unknown>,
  findings: SecurityFinding[],
): void {
  const deps = {
    ...asRecord(packageJson['dependencies']),
    ...asRecord(packageJson['devDependencies']),
  };
  for (const [name, version] of Object.entries(deps)) {
    if (
      typeof version === 'string' &&
      (/^[\^~]/.test(version) || version === '*' || version === 'latest')
    ) {
      findings.push({
        id: `dependency-pin:${name}`,
        severity: 'medium',
        message: `Dependency ${name} uses floating range ${version}; pin before release`,
      });
    }
  }
}

/** Audit redaction. */
function auditRedaction(findings: SecurityFinding[]): void {
  const secret = 'security-audit-redaction-token';
  const lines: string[] = [];
  const logger = createLogger({
    level: 'info',
    secrets: [secret],
    writeLine: (line) => lines.push(line),
  });
  logger.log('info', `token=${secret}`, { request_id: secret });
  if (lines.some((line) => line.includes(secret))) {
    findings.push({
      id: 'log-redaction',
      severity: 'high',
      message: 'Logger failed to redact a configured secret',
    });
  }
}

/** As record. */
function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

if (import.meta.main) {
  const audit = await auditSecurity();
  for (const finding of audit.findings) {
    const stream = finding.severity === 'high' ? console.error : console.warn;
    stream(`[${finding.severity}] ${finding.message}`);
  }
  if (!audit.ok) {
    throw new Error('Security audit found high-severity findings');
  }
  console.log(
    `Security audit passed: ${audit.scannedFiles} files, ${audit.dependencyCount} direct dependencies, ${audit.findings.length} non-blocking finding(s).`,
  );
}
