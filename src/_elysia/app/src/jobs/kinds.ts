import { join } from 'node:path';
import { repositoryRoot } from '../paths.ts';
import type { JobRequest } from '../protocol.ts';

export interface BuiltJobCommand {
  readonly kind: 'run' | 'season';
  readonly argv: readonly string[];
  readonly argvSummary: string;
  readonly seasonId?: string;
}

export interface JobCommandOptions {
  readonly dataDir: string;
}

function cliEntryPath(): string {
  return join(repositoryRoot, 'src/farmbench/cli.ts');
}

function pushFlag(argv: string[], flag: string, value: string | number): void {
  argv.push(flag, String(value));
}

export function buildJobCommand(
  request: JobRequest,
  options: JobCommandOptions,
): BuiltJobCommand {
  const argv: string[] = [process.execPath, cliEntryPath()];
  const summary: string[] = ['farmbench'];
  if (request.kind === 'run') {
    argv.push('run');
    summary.push('run');
    pushFlag(argv, '--driver', request.driver);
    summary.push('--driver', request.driver);
    if (request.seed !== undefined) {
      pushFlag(argv, '--seed', request.seed);
    }
    if (request.years !== undefined) {
      pushFlag(argv, '--years', request.years);
      summary.push('--years', String(request.years));
    }
    if (request.provider !== undefined) {
      pushFlag(argv, '--provider', request.provider);
      summary.push('--provider', request.provider);
    }
    if (request.model !== undefined) {
      pushFlag(argv, '--model', request.model);
      summary.push('--model', request.model);
    }
    if (request.observability !== undefined) {
      pushFlag(argv, '--observability', request.observability);
      summary.push('--observability', request.observability);
    }
    if (request.perturbation !== undefined) {
      pushFlag(argv, '--perturbation', request.perturbation);
      summary.push('--perturbation', request.perturbation);
    }
    return { kind: 'run', argv, argvSummary: summary.join(' ') };
  }

  argv.push('season');
  summary.push('season');
  if (request.seasonId !== undefined) {
    pushFlag(argv, '--season', request.seasonId);
    summary.push('--season', request.seasonId);
  }
  pushFlag(argv, '--provider', request.provider);
  summary.push('--provider', request.provider);
  for (const model of request.models) {
    pushFlag(argv, '--model', model);
    summary.push('--model', model);
  }
  for (const seed of request.seeds ?? []) {
    pushFlag(argv, '--seed', seed);
  }
  if (request.runs !== undefined) {
    pushFlag(argv, '--runs', request.runs);
    summary.push('--runs', String(request.runs));
  }
  if (request.days !== undefined) {
    pushFlag(argv, '--days', request.days);
    summary.push('--days', String(request.days));
  }
  if (request.maxParallel !== undefined) {
    pushFlag(argv, '--max-parallel', request.maxParallel);
    summary.push('--max-parallel', String(request.maxParallel));
  }
  if (request.observability !== undefined) {
    pushFlag(argv, '--observability', request.observability);
    summary.push('--observability', request.observability);
  }
  if (request.perturbation !== undefined) {
    pushFlag(argv, '--perturbation', request.perturbation);
    summary.push('--perturbation', request.perturbation);
  }
  if (request.difficulty !== undefined) {
    pushFlag(argv, '--difficulty', request.difficulty);
    summary.push('--difficulty', request.difficulty);
  }
  if (request.resume === true) {
    argv.push('--resume');
    summary.push('--resume');
  }
  pushFlag(argv, '--data-dir', options.dataDir);
  return {
    kind: 'season',
    argv,
    argvSummary: summary.join(' '),
    ...(request.seasonId === undefined ? {} : { seasonId: request.seasonId }),
  };
}
