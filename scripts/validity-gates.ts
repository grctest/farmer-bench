/** Reports V1-V9 release evidence and exits nonzero when publication is blocked. */
import {
  type ValidityEvidence,
  validityReleaseReport,
} from '../src/farmbench/validity/gates.ts';

const USAGE = `Usage: bun run validity:gates -- <evidence.json> [--pretty]

Evaluates the deterministic V1-V9 publication gates from a JSON evidence file.
Every missing section fails closed. Exit 0 means all gates passed; exit 1 means
publication is blocked or the evidence file is invalid.`;

async function main(args: readonly string[]): Promise<number> {
  const positional = args.filter((arg) => !arg.startsWith('--'));
  const pretty = args.includes('--pretty');
  if (args.includes('--help') || args.includes('-h')) {
    console.log(USAGE);
    return 0;
  }
  const path = positional[0];
  if (path === undefined || positional.length !== 1) {
    console.error(USAGE);
    return 1;
  }
  let evidence: ValidityEvidence;
  try {
    const parsed = JSON.parse(await Bun.file(path).text()) as unknown;
    if (
      parsed === null ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed)
    ) {
      throw new TypeError('validity evidence must be a JSON object');
    }
    evidence = parsed as ValidityEvidence;
  } catch (error) {
    console.error(
      `Unable to read validity evidence: ${error instanceof Error ? error.message : String(error)}`,
    );
    return 1;
  }
  try {
    const report = validityReleaseReport(evidence);
    console.log(JSON.stringify(report, null, pretty ? 2 : 0));
    return report.publishable ? 0 : 1;
  } catch (error) {
    console.error(
      `Invalid validity evidence: ${error instanceof Error ? error.message : String(error)}`,
    );
    return 1;
  }
}

process.exitCode = await main(process.argv.slice(2));
