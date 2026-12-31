import { parse, stringify, transforms } from '../../src/index.js';
import { flow } from '../../src/transforms/index.js';
import { seedBlock } from '../../src/util.js';
import { Block } from '../../src/primitives.js';

const t0 = (b: Block): Block => ({ ...b, description: b.description + ' t0' });
const t1 = (b: Block): Block => ({ ...b, description: b.description + ' t1' });

test('multiple', () => {
  const block = seedBlock({ description: 'test' });
  expect(flow(t0, t1)(block).description).toBe('test t0 t1');
});

test('one', () => {
  const block = seedBlock({ description: 'test' });
  expect(flow(t0)(block).description).toBe('test t0');
});

test('none', () => {
  const block = seedBlock({ description: 'test' });
  expect(flow()(block).description).toBe('test');
});

test.each([
  { name: 'align', transform: transforms.align() },
  { name: 'indent', transform: transforms.indent(4) },
  { name: 'crlf', transform: transforms.crlf('CRLF') },
])('$name keeps the input tag lines intact', ({ transform }) => {
  const [input] = parse(`/**
 * @param    {string} name the name
 * @returns {string} greeting
 */`);
  const original = stringify(input.tags[0].source);
  const result = transform(input);

  expect(stringify(input.tags[0].source)).toBe(original);
  expect(input.tags[0].source[0]).toBe(input.source[1]);
  expect(result.tags[0].source[0]).toBe(result.source[1]);
  expect(result.tags[0].source[0]).not.toBe(input.source[1]);
});
