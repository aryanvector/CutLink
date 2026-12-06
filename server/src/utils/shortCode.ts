import { randomInt } from 'node:crypto';

const BASE62_ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DEFAULT_LENGTH = 7;

export function generateShortCode(length = DEFAULT_LENGTH): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += BASE62_ALPHABET[randomInt(0, BASE62_ALPHABET.length)];
  }
  return code;
}

