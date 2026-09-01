import { tokenize } from './tokenize.ts';

export type DiffType = 'equal' | 'delete' | 'insert';

export interface DiffOp {
  type: DiffType;
  text: string;
}

function buildTable(left: string[], right: string[]): number[][] {
  const rows = left.length + 1;
  const cols = right.length + 1;
  const table = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  for (let i = left.length - 1; i >= 0; i -= 1) {
    for (let j = right.length - 1; j >= 0; j -= 1) {
      if (left[i] === right[j]) {
        table[i][j] = table[i + 1][j + 1] + 1;
      } else {
        table[i][j] = Math.max(table[i + 1][j], table[i][j + 1]);
      }
    }
  }
  return table;
}

export function diffWords(left: string[], right: string[]): DiffOp[] {
  const table = buildTable(left, right);
  const ops: DiffOp[] = [];
  let i = 0;
  let j = 0;
  while (i < left.length && j < right.length) {
    if (left[i] === right[j]) {
      ops.push({ type: 'equal', text: left[i] });
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      ops.push({ type: 'delete', text: left[i] });
      i += 1;
    } else {
      ops.push({ type: 'insert', text: right[j] });
      j += 1;
    }
  }
  while (i < left.length) {
    ops.push({ type: 'delete', text: left[i] });
    i += 1;
  }
  while (j < right.length) {
    ops.push({ type: 'insert', text: right[j] });
    j += 1;
  }
  return ops;
}

function markContext(ops: DiffOp[], context: number): boolean[] {
  const keep = new Array<boolean>(ops.length).fill(false);
  for (let index = 0; index < ops.length; index += 1) {
    if (ops[index].type === 'equal') continue;
    const start = Math.max(0, index - context);
    const end = Math.min(ops.length - 1, index + context);
    for (let cursor = start; cursor <= end; cursor += 1) keep[cursor] = true;
  }
  return keep;
}

function formatOp(op: DiffOp): string {
  if (op.type === 'equal') return op.text;
  if (op.type === 'delete') return `[-${op.text}-]`;
  return `{+${op.text}+}`;
}

export interface RenderOptions {
  context?: number;
}

export function renderDiff(leftText: string, rightText: string, options: RenderOptions = {}): string {
  const context = options.context ?? 2;
  if (!Number.isInteger(context) || context < 0) {
    throw new Error('context must be a non-negative integer');
  }
  const left = tokenize(leftText);
  const right = tokenize(rightText);
  const ops = diffWords(left, right);
  if (ops.every((op) => op.type === 'equal')) return 'No word-level changes.';
  const keep = markContext(ops, context);
  const parts: string[] = [];
  let skipped = false;
  for (let index = 0; index < ops.length; index += 1) {
    const op = ops[index];
    if (keep[index]) {
      if (skipped && parts.length > 0) parts.push('…');
      skipped = false;
      parts.push(formatOp(op));
    } else if (op.type === 'equal') {
      skipped = true;
    } else {
      parts.push(formatOp(op));
    }
  }
  return parts.join(' ');
}
