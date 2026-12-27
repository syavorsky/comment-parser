import { Line, Tokens, BlockMarkers, Markers } from '../primitives.js';
import { seedTokens, splitSpace, splitCR } from '../util.js';

export interface Options {
  startLine: number;
  markers: BlockMarkers;
}

export interface Parser {
  /**
   * Takes the source line by line, returns the block lines once the block is closed.
   * The `source` of the closing line ends where the block does
   */
  (source: string): Line[] | null;
  /**
   * Takes the rest of the line the last block was closed at, keeps the line number
   */
  remainder(source: string): Line[] | null;
}

// end marker overlaps the start marker, e.g. "/**/" is an empty plain comment
const isEmptyComment = (source: string, markers: BlockMarkers) => {
  if (markers.start.includes(markers.end)) return false;
  const end = source.indexOf(markers.end, 1);
  return end !== -1 && end < markers.start.length;
};

export default function getParser({
  startLine = 0,
  markers = Markers,
}: Partial<Options> = {}): Parser {
  let block: Line[] | null = null;
  let num = startLine;

  // if the end marker may be a part of the start one, there is no way to tell if it closes
  // the block or belongs to the text, so it has to be the last thing in the line
  const isEndAmbiguous = markers.start.includes(markers.end);

  function parseSource(source: string): Line[] | null {
    let rest = source;
    const tokens: Tokens = seedTokens();

    [tokens.lineEnd, rest] = splitCR(rest);
    [tokens.start, rest] = splitSpace(rest);

    if (
      block === null &&
      rest.startsWith(markers.start) &&
      !rest.startsWith(markers.nostart) &&
      !isEmptyComment(rest, markers)
    ) {
      block = [];
      tokens.delimiter = rest.slice(0, markers.start.length);
      rest = rest.slice(markers.start.length);
      [tokens.postDelimiter, rest] = splitSpace(rest);
    }

    if (block === null) {
      num++;
      return null;
    }

    if (!isEndAmbiguous) {
      const end = rest.indexOf(markers.end);
      const after = end === -1 ? '' : rest.slice(end + markers.end.length);
      // leave out everything following the block
      if (after.trim() !== '') {
        rest = rest.slice(0, -after.length);
        source = source.slice(0, -(after + tokens.lineEnd).length);
        tokens.lineEnd = '';
      }
    }

    const isClosed = rest.trimEnd().endsWith(markers.end);

    if (
      tokens.delimiter === '' &&
      rest.startsWith(markers.delim) &&
      !rest.startsWith(markers.end)
    ) {
      tokens.delimiter = markers.delim;
      rest = rest.slice(markers.delim.length);
      [tokens.postDelimiter, rest] = splitSpace(rest);
    }

    if (isClosed) {
      const trimmed = rest.trimEnd();
      tokens.end = rest.slice(trimmed.length - markers.end.length);
      rest = trimmed.slice(0, -markers.end.length);
    }

    tokens.description = rest;
    block.push({ number: num, source, tokens });
    num++;

    if (isClosed) {
      const result = block.slice();
      block = null;
      return result;
    }

    return null;
  }

  parseSource.remainder = (source: string) => {
    num--;
    return parseSource(source);
  };

  return parseSource;
}
