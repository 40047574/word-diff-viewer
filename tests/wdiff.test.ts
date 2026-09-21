import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { tokenize } from '../src/tokenize.ts';
import { diffWords, renderDiff } from '../src/diff.ts';
import { parseArgs, run } from '../src/cli.ts';

test('tokenize splits on whitespace', () => {
  assert.deepEqual(tokenize('  one   two  three  '), ['one', 'two', 'three']);
});

test('diffWords marks an inserted word', () => {
  const ops = diffWords(['a', 'b'], ['a', 'c', 'b']);
  assert.deepEqual(ops.map((op) => op.type), ['equal', 'insert', 'equal']);
  assert.equal(ops[1].text, 'c');
});

test('diffWords marks a replacement', () => {
  const ops = diffWords(['old', 'text'], ['new', 'text']);
  assert.deepEqual(ops.map((op) => op.type), ['delete', 'insert', 'equal']);
});

test('renderDiff formats deletions and insertions', () => {
  const output = renderDiff('the old cron job', 'the new cron job', { context: 2 });
  assert.ok(output.includes('[-old-]'));
  assert.ok(output.includes('{+new+}'));
});

test('renderDiff keeps nearby context', () => {
  const output = renderDiff('one two three four five six', 'one two three four five seven', { context: 1 });
  assert.ok(output.includes('five [-six-] {+seven+}'));
});

test('renderDiff collapses distant unchanged words', () => {
  const output = renderDiff('a b c d e f g h i j k l', 'a X c d e f g h i j k Y', { context: 1 });
  assert.ok(output.includes('…'));
  assert.ok(output.includes('[-b-]'));
  assert.ok(output.includes('{+Y+}'));
});

test('renderDiff reports no changes', () => {
  assert.equal(renderDiff('same words', 'same words'), 'No word-level changes.');
});

test('renderDiff rejects a negative context', () => {
  assert.throws(() => renderDiff('a', 'b', { context: -1 }), /non-negative/);
});

test('parseArgs uses the default context', () => {
  const options = parseArgs(['left.txt', 'right.txt']);
  assert.equal(options.context, 2);
  assert.equal(options.leftPath, 'left.txt');
  assert.equal(options.rightPath, 'right.txt');
});

test('parseArgs reads a custom context', () => {
  const options = parseArgs(['left.txt', 'right.txt', '--context', '4']);
  assert.equal(options.context, 4);
});

test('parseArgs rejects unknown options', () => {
  assert.throws(() => parseArgs(['--bogus']), /unknown option/);
});

test('run reads files and prints a diff', () => {
  const dir = mkdtempSync(join(tmpdir(), 'wdiff-'));
  const left = join(dir, 'left.txt');
  const right = join(dir, 'right.txt');
  writeFileSync(left, 'old cron job');
  writeFileSync(right, 'new cron job');
  const original = console.log;
  const lines: string[] = [];
  console.log = (value?: unknown) => {
    lines.push(String(value));
  };
  try {
    assert.equal(run([left, right]), 0);
  } finally {
    console.log = original;
    rmSync(dir, { recursive: true, force: true });
  }
  assert.ok(lines.join(' ').includes('[-old-] {+new+}'));
});
