import { Block, Line, Problem, BlockMarkers, Markers } from '../primitives.js';
import { splitLines } from '../util.js';
import blockParser from './block-parser.js';
import sourceParser from './source-parser.js';
import specParser from './spec-parser.js';
import { Tokenizer } from './tokenizers/index.js';
import tokenizeTag from './tokenizers/tag.js';
import tokenizeType from './tokenizers/type.js';
import tokenizeName from './tokenizers/name.js';
import tokenizeDescription, {
  getJoiner as getDescriptionJoiner,
  Joiner as DescriptionJoiner,
} from './tokenizers/description.js';

export interface Options {
  // start count for source line numbers
  startLine: number;
  // escaping chars sequence marking wrapped content literal for the parser
  fence: string;
  // block and comment description compaction strategy
  // a function applies to descriptions only, types are compacted then
  spacing: 'compact' | 'preserve' | 'dedent' | DescriptionJoiner;
  // comment description markers
  markers: BlockMarkers;
  // tokenizer functions extracting name, type, and description out of tag, see Tokenizer
  tokenizers: Tokenizer[];
}

export type Parser = (source: string) => Block[];

export default function getParser({
  startLine = 0,
  fence = '```',
  spacing = 'compact',
  markers = Markers,
  tokenizers = [
    tokenizeTag(),
    tokenizeType(typeof spacing === 'function' ? 'compact' : spacing),
    tokenizeName(),
    tokenizeDescription(spacing, markers),
  ],
}: Partial<Options> = {}): Parser {
  if (startLine < 0 || startLine % 1 > 0) throw new Error('Invalid startLine');

  const parseSource = sourceParser({ startLine, markers });
  const parseBlock = blockParser({ fence });
  const parseSpec = specParser({ tokenizers });
  const joinDescription = getDescriptionJoiner(spacing);

  return function (source: string): Block[] {
    const blocks: Block[] = [];
    const addBlock = (lines: Line[]) => {
      const sections = parseBlock(lines);
      const specs = sections.slice(1).map(parseSpec);

      blocks.push({
        description: joinDescription(sections[0], markers),
        tags: specs,
        source: lines,
        problems: specs.reduce(
          (acc: Problem[], spec) => acc.concat(spec.problems),
          []
        ),
      });
    };

    for (const line of splitLines(source)) {
      let rest = line;
      let lines = parseSource(rest);

      // there may be more blocks in the same line
      while (lines !== null) {
        addBlock(lines);
        rest = rest.slice(lines[lines.length - 1].source.length);
        lines = rest === '' ? null : parseSource.remainder(rest);
      }
    }
    return blocks;
  };
}
