/**
 * Consumers run this package on Node, while the test suite runs on bun. This
 * imports the published entry points by package name, without a DOM, and checks
 * that a code still decodes. Run with `bun run test:node`; CI runs it on each
 * supported Node line.
 */
import assert from 'node:assert/strict';
import { defineQrify } from '@kiliannnnn/qrify';
import { encode, toSVG } from '@kiliannnnn/qrify/core';
import { decode } from './helpers.js';

assert.equal(typeof globalThis.HTMLElement, 'undefined');
assert.equal(defineQrify(), undefined);

const payload = 'café 👋 こんにちは';
assert.equal(decode(encode(payload, { ecc: 'Q' })), payload);
assert.match(toSVG(payload), /^<svg [\s\S]*<\/svg>$/);
assert.throws(() => encode('z'.repeat(5000)), RangeError);

console.log(`qrify works on Node ${process.versions.node}`);
