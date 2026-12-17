import { Transform } from './index.js';
import { Block, Line } from '../primitives.js';
import { rewireSource } from '../util.js';

const pull = (offset: number) => (str: string) => str.slice(offset);
const push = (offset: number) => {
  const space = ''.padStart(offset, ' ');
  return (str: string) => str + space;
};

export default function indent(pos: number): Transform {
  let shift: ((string: string) => string) | undefined;
  const pad = (start: string) => {
    if (shift === undefined) {
      const offset = pos - start.length;
      shift = offset > 0 ? push(offset) : pull(-offset);
    }
    return shift(start);
  };

  const update = (line: Line): Line => ({
    ...line,
    tokens: { ...line.tokens, start: pad(line.tokens.start) },
  });

  return ({ source, ...fields }: Block): Block => {
    shift = undefined;
    return rewireSource({ ...fields, source: source.map(update) });
  };
}
