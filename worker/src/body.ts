// Reading a write's body, with the same refusals as internal/server.
import { Refused } from './refused';

const badJSON = () => new Refused(400, 'that is not the expected JSON');

/** At most limit bytes of the body. */
async function upTo(request: Request, limit: number): Promise<string> {
  const reader = request.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let text = '';
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new Refused(413, 'too large');
    }
    text += decoder.decode(value, { stream: true });
  }
}

type Kinds = {
  string: string;
  number: number;
  int: number;
  bool: boolean;
  strings: string[];
  /** Its own keys are the caller's to check. */
  object: Record<string, unknown>;
};
export type Shape = Record<string, keyof Kinds>;
/** A field left out, or null, is absent: an edit leaves it as it is. */
export type Fields<S extends Shape> = { [K in keyof S]?: Kinds[S[K]] };

function fits(value: unknown, kind: keyof Kinds): boolean {
  switch (kind) {
    case 'string':
      return typeof value === 'string';
    case 'number':
      return typeof value === 'number';
    case 'int':
      return Number.isSafeInteger(value);
    case 'bool':
      return typeof value === 'boolean';
    case 'strings':
      return Array.isArray(value) && value.every((v) => v === null || typeof v === 'string');
    case 'object':
      return typeof value === 'object' && !Array.isArray(value);
  }
}

/**
 * A small JSON object with no other keys than the shape's, each of its type. Demanding the JSON type
 * also keeps a plain HTML form from writing.
 */
export async function readFields<S extends Shape>(
  request: Request,
  shape: S,
  limit = 8 << 10,
): Promise<Fields<S>> {
  const type = request.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase();
  if (type !== 'application/json') throw new Refused(415, 'send JSON');
  const text = await upTo(request, limit);
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw badJSON();
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw badJSON();
  const out: Record<string, unknown> = {};
  for (const [key, field] of Object.entries(value)) {
    const kind = Object.hasOwn(shape, key) ? shape[key] : undefined;
    if (!kind) throw badJSON();
    if (field === null) continue;
    if (!fits(field, kind)) throw badJSON();
    out[key] = kind === 'strings' ? (field as (string | null)[]).map((v) => v ?? '') : field;
  }
  return out as Fields<S>;
}
