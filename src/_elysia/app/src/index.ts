import { runServeCommand } from './serve.ts';

const server = await runServeCommand(process.argv.slice(2));
if (server === undefined) process.exit(0);
