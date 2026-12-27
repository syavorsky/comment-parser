import getParser from '../../src/parser/index.js';
import getStringifier from '../../src/stringifier/index.js';
import alignTransform from '../../src/transforms/align.js';
import { Block } from '../../src/primitives.js';
import {
  seedTokens,
  seedSpec,
  rewireSource,
  rewireSpecs,
} from '../../src/util.js';

test('source to spec', () => {
  const block = {
    description: '',
    tags: [
      {
        tag: 'my-tag',
        name: '',
        type: '',
        optional: false,
        description: '',
        problems: [],
        source: [
          {
            number: 2,
            source: '...changed in spec...',
            tokens: seedTokens({ name: '...changed in spec...' }),
          },
        ],
      },
    ],
    source: [
      {
        number: 1,
        source: 'source line 1',
        tokens: seedTokens(),
      },
      {
        number: 2,
        source: 'source line 2',
        tokens: seedTokens({ name: 'source' }),
      },
    ],
    problems: [],
  };

  // source is unsynced
  expect(block.source[1] === block.tags[0].source[0]).toBe(false);

  rewireSource(block);

  // source is referenced
  expect(block.source[1] === block.tags[0].source[0]).toBe(true);

  // non-tag line stays unchanged
  expect(block.source[0].source).toEqual('source line 1');
  // tag-holding source line stays unchanged
  expect(block.source[1].source).toEqual('source line 2');
  expect(block.source[1].tokens.name).toEqual('source');
  // tag source inherits block source
  expect(block.tags[0].source[0].source).toEqual('source line 2');
  expect(block.tags[0].source[0].tokens.name).toEqual('source');
});

test('spec to source', () => {
  const block = {
    description: '',
    tags: [
      {
        tag: 'my-tag',
        name: '',
        type: '',
        optional: false,
        description: '',
        problems: [],
        source: [
          {
            number: 2,
            source: '...changed in spec...',
            tokens: seedTokens({ name: '...changed in spec...' }),
          },
        ],
      },
    ],
    source: [
      {
        number: 1,
        source: 'source line 1',
        tokens: seedTokens(),
      },
      {
        number: 2,
        source: 'source line 2',
        tokens: seedTokens({ name: 'source' }),
      },
    ],
    problems: [],
  };

  // source is unsynced
  expect(block.source[1] === block.tags[0].source[0]).toBe(false);

  rewireSpecs(block);

  // source is referenced
  expect(block.source[1] === block.tags[0].source[0]).toBe(true);

  // non-tag line stays unchanged
  expect(block.source[0].source).toEqual('source line 1');
  // tag-holding source line inherits spec source
  expect(block.source[1].source).toEqual('...changed in spec...');
  expect(block.source[1].tokens.name).toEqual('...changed in spec...');
  // tag source inherits block source
  expect(block.tags[0].source[0].source).toEqual('...changed in spec...');
  expect(block.tags[0].source[0].tokens.name).toEqual('...changed in spec...');
});

describe('added and removed lines', () => {
  const stringify = getStringifier();
  const parse = (...lines: string[]) => getParser()(lines.join('\n'))[0];

  const parseTags = () =>
    parse('/**', ' * desc', ' * @a one', ' * @b two', ' * @c three', ' */');

  const newLine = (description: string, number = 100, tag = '') => ({
    number,
    source: '',
    tokens: seedTokens({
      start: ' ',
      delimiter: '*',
      postDelimiter: ' ',
      tag,
      postTag: tag && ' ',
      description,
    }),
  });

  const newSpec = (tag: string, description: string) =>
    seedSpec({
      tag,
      description,
      source: [newLine(description, 200, '@' + tag)],
    });

  const tagLines = (block: Block) =>
    block.tags.map(({ tag, source }) => [tag, ...source.map((l) => l.number)]);

  // every tag line has to be the same object as in the block source
  const expectWired = (block: Block) =>
    block.tags.forEach((spec) =>
      spec.source.forEach((line) => expect(block.source).toContain(line))
    );

  describe('rewireSource', () => {
    test('removed tag line drops the tag', () => {
      const block = parseTags();
      block.source.splice(3, 1);
      rewireSource(block);
      expect(tagLines(block)).toEqual([
        ['a', 2],
        ['c', 4, 5],
      ]);
      expectWired(block);
    });

    test('removed continuation line', () => {
      const block = parse('/**', ' * @a one', ' * more', ' * @b two', ' */');
      block.source.splice(2, 1);
      rewireSource(block);
      expect(tagLines(block)).toEqual([
        ['a', 1],
        ['b', 3, 4],
      ]);
      expectWired(block);
    });

    test.each([100, 2, 3])('added line, number %d', (number) => {
      const block = parseTags();
      block.source.splice(3, 0, newLine('added', number));
      // number 3 is taken by the tag @b, so the first line having it goes there
      rewireSource(block);
      expect(block.tags.map(({ source }) => source.length)).toEqual(
        number === 3 ? [1, 2, 2] : [2, 1, 2]
      );
      expectWired(block);
    });

    test('added description and tag lines have no spec', () => {
      const block = parseTags();
      block.source.splice(
        3,
        0,
        newLine('new', 101, '@new'),
        newLine('more', 102)
      );
      block.source.splice(2, 0, newLine('added', 100));
      rewireSource(block);
      expect(tagLines(block)).toEqual([
        ['a', 2],
        ['b', 3],
        ['c', 4, 5],
      ]);
      expectWired(block);
    });

    test('tag with no source is kept', () => {
      const block = parseTags();
      block.tags.push(seedSpec({ tag: 'd' }));
      rewireSource(block);
      expect(block.tags).toHaveLength(4);
    });

    test('transform after a line is removed', () => {
      const block = parseTags();
      block.source.splice(3, 1);
      const align = alignTransform();
      expect(stringify(align(align(block)))).toBe(
        ['/**', ' * desc', ' * @a  one', ' * @c  three', ' */'].join('\n')
      );
    });
  });

  describe('rewireSpecs', () => {
    const cases: [string, string[], (block: Block) => unknown, string[]][] = [
      [
        'line added to a tag, number is repeated',
        ['/**', ' * desc', ' * @a one', ' * @b two', ' */'],
        ({ tags }) => tags[0].source.push(newLine('added', 2)),
        ['/**', ' * desc', ' * @a one', ' * added', ' * @b two', ' */'],
      ],
      [
        'line removed from a tag',
        ['/**', ' * @a one', ' * more', ' * @b two', ' */'],
        ({ tags }) => tags[0].source.pop(),
        ['/**', ' * @a one', ' * @b two', ' */'],
      ],
      [
        'tag removed',
        ['/**', ' * desc', ' * @a one', ' * @b two', ' */'],
        ({ tags }) => tags.shift(),
        ['/**', ' * desc', ' * @b two', ' */'],
      ],
      [
        'last tag removed',
        ['/**', ' * desc', ' * @a one', ' * @b two', ' */'],
        ({ tags }) => tags.pop(),
        ['/**', ' * desc', ' * @a one', ' */'],
      ],
      [
        'all tags removed',
        ['/**', ' * desc', ' * @a one', ' */'],
        ({ tags }) => tags.pop(),
        ['/**', ' * desc', ' */'],
      ],
      [
        'tags reordered',
        ['/**', ' * @a one', ' * @b two', ' */'],
        ({ tags }) => tags.reverse(),
        ['/**', ' * @b two', ' * @a one', ' */'],
      ],
      [
        'tag appended',
        ['/**', ' * @a one', ' */'],
        ({ tags }) => tags.push(newSpec('new', 'tag')),
        ['/**', ' * @a one', ' * @new tag', ' */'],
      ],
      [
        'tag added to a block without tags',
        ['/**', ' * desc', ' */'],
        ({ tags }) => tags.push(newSpec('new', 'tag')),
        ['/**', ' * desc', ' * @new tag', ' */'],
      ],
      [
        'tag added to a one-liner without tags',
        ['/** desc */'],
        ({ tags }) => tags.push(newSpec('new', 'tag')),
        ['/** desc ', ' * @new tag', ' */'],
      ],
      [
        'tag added to an empty one-liner',
        ['/** */'],
        ({ tags }) => tags.push(newSpec('new', 'tag')),
        ['/**', ' * @new tag', ' */'],
      ],
      [
        'tag removed from the opening line',
        ['/** @a one', ' * @b two', ' */'],
        ({ tags }) => tags.shift(),
        ['/**', ' * @b two', ' */'],
      ],
      [
        'tag removed from the closing line',
        ['/**', ' * @a one', ' * @b two */'],
        ({ tags }) => tags.pop(),
        ['/**', ' * @a one', ' */'],
      ],
      [
        'line added after the closing line',
        ['/** @a one */'],
        ({ tags }) => tags[0].source.push(newLine('added')),
        ['/** @a one ', ' * added', ' */'],
      ],
      [
        'only tag removed from a one-liner',
        ['/** @a one */'],
        ({ tags }) => tags.pop(),
        ['/**', ' */'],
      ],
      ['no tags', ['/** */'], () => {}, ['/** */']],
      [
        'nothing changed',
        ['/**', ' * desc', ' * @a one', ' */'],
        () => {},
        ['/**', ' * desc', ' * @a one', ' */'],
      ],
    ];

    test.each(cases)('%s', (_, source, change, expected) => {
      const block = parse(...source);
      change(block);
      expect(stringify(rewireSpecs(block)).split('\n')).toEqual(expected);
      expectWired(block);
      // the second run changes nothing
      expect(stringify(rewireSpecs(block)).split('\n')).toEqual(expected);
    });
  });
});
