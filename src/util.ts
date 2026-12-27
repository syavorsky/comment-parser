import { Block, Tokens, Spec, Line } from './primitives.js';

export function isSpace(source: string): boolean {
  return /^\s+$/.test(source);
}

export function hasCR(source: string): boolean {
  return /\r$/.test(source);
}

export function splitCR(source: string): [string, string] {
  const matches = source.match(/\r+$/);
  return matches == null
    ? ['', source]
    : [source.slice(-matches[0].length), source.slice(0, -matches[0].length)];
}

export function splitSpace(source: string): [string, string] {
  const matches = source.match(/^\s+/);
  return matches == null
    ? ['', source]
    : [source.slice(0, matches[0].length), source.slice(matches[0].length)];
}

export function splitLines(source: string): string[] {
  return source.split(/\n/);
}

export function seedBlock(block: Partial<Block> = {}): Block {
  return {
    description: '',
    tags: [],
    source: [],
    problems: [],
    ...block,
  };
}

export function seedSpec(spec: Partial<Spec> = {}): Spec {
  return {
    tag: '',
    name: '',
    type: '',
    optional: false,
    description: '',
    problems: [],
    source: [],
    ...spec,
  };
}

export function seedTokens(tokens: Partial<Tokens> = {}): Tokens {
  return {
    start: '',
    delimiter: '',
    postDelimiter: '',
    tag: '',
    postTag: '',
    name: '',
    postName: '',
    type: '',
    postType: '',
    description: '',
    end: '',
    lineEnd: '',
    ...tokens,
  };
}

/**
 * Assures Block.tags[].source contains references to the Block.source items,
 * using Block.source as a source of truth. This is a counterpart of rewireSpecs
 *
 * Lines added to Block.source go to the tag they follow. Lines removed from it are
 * removed from the tags too, and so are the tags having no lines left
 * @param block parsed coments block
 */
export function rewireSource(block: Block): Block {
  const owners = new Map<number, Spec>();
  const sources = new Map<Spec, Line[]>();
  for (const spec of block.tags) {
    sources.set(spec, []);
    for (const line of spec.source) owners.set(line.number, spec);
  }

  const seen = new Set<number>();
  let current: Spec | undefined;
  for (const line of block.source) {
    const owner = owners.get(line.number);
    // an added line may repeat the number of the existing one
    const isKnown = !seen.has(line.number) || line.tokens.tag !== '';
    seen.add(line.number);
    if (owner !== undefined && isKnown) {
      current = owner;
    } else if (line.tokens.tag !== '') {
      // a new tag, there is no Spec for it
      current = undefined;
    }
    if (current !== undefined) sources.get(current)!.push(line);
  }

  block.tags = block.tags.filter((spec) => {
    const hadLines = spec.source.length > 0;
    spec.source = sources.get(spec)!;
    return !hadLines || spec.source.length > 0;
  });
  return block;
}

/**
 * Assures Block.source contains references to the Block.tags[].source items,
 * using Block.tags[].source as a source of truth. This is a counterpart of rewireSource
 *
 * Lines added to or removed from the tags are added to or removed from Block.source.
 * The opening and closing markers always stay in place
 * @param block parsed coments block
 */
export function rewireSpecs(block: Block): Block {
  const lines = block.tags.reduce(
    (acc: Line[], spec) => acc.concat(spec.source),
    []
  );
  const numbers = new Set(lines.map((line) => line.number));

  // everything starting from the first tag belongs to the tags
  let start = block.source.findIndex(({ tokens }) => tokens.tag !== '');
  if (start === -1)
    start = block.source.findIndex((line) => numbers.has(line.number));
  if (start === -1) {
    if (lines.length === 0) return block;
    // no tags in the source yet, add them right before the closing line
    start = block.source.length;
    if (start > 0 && !hasContent(block.source[start - 1])) start--;
  }

  const tail = block.source.slice(start);
  const isSameLines =
    tail.length === lines.length &&
    tail.every((line, i) => line.number === lines[i].number);

  block.source = block.source
    .slice(0, start)
    .concat(isSameLines ? lines : wrapLines(block.source, start, lines));
  return block;
}

const hasContent = ({ tokens }: Line) =>
  tokens.tag + tokens.type + tokens.name + tokens.description !== '';

// keeps the opening and closing markers of the original source around the changed lines
function wrapLines(source: Line[], start: number, lines: Line[]): Line[] {
  if (source.length === 0) return lines;

  const first = source[0];
  const last = source[source.length - 1];
  const { end, lineEnd } = last.tokens;

  // the closing line goes last, whatever tag it came with
  const closing = lines.find((line) => line.tokens.end !== '') || last;
  const body = lines.filter((line) => line !== closing || hasContent(line));

  // the opening line was holding a tag which is gone
  if (start === 0 && !lines.some((line) => line.number === first.number)) {
    const { start, delimiter } = first.tokens;
    body.unshift({
      ...first,
      tokens: seedTokens({ start, delimiter, lineEnd: first.tokens.lineEnd }),
    });
  }

  if (end === '') return body;
  if (!hasContent(closing) && closing !== first) return body.concat(closing);
  if (body[body.length - 1] === closing) return body;

  // the closing marker shares the line with the content, move it to its own line
  if (lines.includes(closing) || source.indexOf(closing) < start)
    closing.tokens.end = '';
  const indent = first.tokens.start + ' ';
  return body.concat({
    number: last.number,
    source: indent + end,
    tokens: seedTokens({ start: indent, end, lineEnd }),
  });
}
