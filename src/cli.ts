import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { renderDiff } from './diff.ts';

export interface CliOptions {
  leftPath: string;
  rightPath: string;
  context: number;
  help: boolean;
}

const USAGE = `Usage: wdiff <left.txt> <right.txt> [--context N]

Show word-level changes between two short text files.
Deleted words look like [-old-]; inserted words look like {+new+}.`;

export function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = { leftPath: '', rightPath: '', context: 2, help: false };
  const files: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
      continue;
    }
    if (arg === '--context') {
      const raw = argv[index + 1];
      if (raw === undefined) throw new Error('--context needs a value');
      const value = Number(raw);
      if (!Number.isInteger(value) || value < 0) {
        throw new Error('--context must be a non-negative integer');
      }
      options.context = value;
      index += 1;
      continue;
    }
    if (arg.startsWith('-')) throw new Error(`unknown option: ${arg}`);
    files.push(arg);
  }
  if (files.length > 2) throw new Error('expected at most two input files');
  options.leftPath = files[0] ?? '';
  options.rightPath = files[1] ?? '';
  return options;
}

export function run(argv: string[]): number {
  try {
    const options = parseArgs(argv);
    if (options.help) {
      console.log(USAGE);
      return 0;
    }
    if (!options.leftPath || !options.rightPath) {
      console.error(USAGE);
      return 2;
    }
    const leftText = readFileSync(resolve(options.leftPath), 'utf8');
    const rightText = readFileSync(resolve(options.rightPath), 'utf8');
    console.log(renderDiff(leftText, rightText, { context: options.context }));
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`wdiff: ${message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = run(process.argv.slice(2));
}
