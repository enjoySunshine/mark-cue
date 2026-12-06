import test from 'node:test';
import assert from 'node:assert/strict';

import { card, cardParts, cardTuple } from '../caption/card.js';
import { scale, scaleParts } from '../ruler/scale.js';
import {
  timecodeParts,
  timecodeTuple,
  formatTimecode,
  frameAt,
  rulerTick,
  frameFromParts,
  msToTimecode,
  fourNumbers,
} from '../timecode.js';
import { runAcceptance, TC_AND_TICKS, FOUR_NUMBERS } from '../scripts/verify.js';

test('题目给出的完整验收序列全部通过', () => {
  const checks = runAcceptance({ log: () => {} });
  assert.ok(Number.isInteger(checks) && checks > 0, 'verify 应返回通过的断言计数');
});

test('第一张表：每个毫秒的时间码串与标尺刻度都与题目一致', () => {
  for (const { ms, tc, tick } of TC_AND_TICKS) {
    assert.equal(card(ms), tc, `card(${ms})`);
    assert.equal(scale(ms).text, tc, `scale(${ms}).text`);
    assert.equal(scale(ms).x, tick, `scale(${ms}).x`);
    assert.equal(rulerTick(ms), tick, `rulerTick(${ms})`);
  }
});

test('第二张表：字幕机在指定毫秒给出时、分、秒、帧四个数字', () => {
  for (const { ms, parts } of FOUR_NUMBERS) {
    assert.deepEqual(cardTuple(ms), parts, `cardTuple(${ms})`);
    assert.deepEqual(timecodeTuple(ms), parts, `timecodeTuple(${ms})`);
    assert.deepEqual(fourNumbers(ms), parts, `fourNumbers(${ms})`);

    const [hours, minutes, seconds, frames] = parts;
    assert.deepEqual(cardParts(ms), { hours, minutes, seconds, frames });
    assert.deepEqual(timecodeParts(ms), { hours, minutes, seconds, frames });
    assert.deepEqual(msToTimecode(ms), { hours, minutes, seconds, frames });
    assert.deepEqual(scaleParts(ms), { hours, minutes, seconds, frames });
  }
});

test('33ms 与 0ms 同属第 0 帧，34ms 进入第 1 帧', () => {
  assert.equal(frameAt(0), 0);
  assert.equal(frameAt(33), 0);
  assert.equal(frameAt(34), 1);
  assert.equal(card(33), '00:00:00:00');
  assert.equal(scale(33).x, 0);
  assert.equal(card(34), '00:00:00:01');
  assert.equal(scale(34).x, 4);
});

test('60060ms 落到 00:01:00:00，60061ms 仍停在这一帧与刻度 7200', () => {
  assert.equal(frameAt(60060), 1800);
  assert.equal(frameAt(60061), 1800);
  assert.equal(card(60060), '00:01:00:00');
  assert.equal(card(60061), '00:01:00:00');
  assert.equal(scale(60060).x, 7200);
  assert.equal(scale(60061).x, 7200);
  assert.deepEqual(cardTuple(60060), [0, 1, 0, 0]);
});

test('字幕串与标尺串在所有验收毫秒上彼此相同', () => {
  for (const { ms } of [...TC_AND_TICKS, ...FOUR_NUMBERS]) {
    assert.equal(card(ms), scale(ms).text, `@${ms}`);
  }
});

test('标尺刻度由同一组四个数字还原帧号后乘 4 得到', () => {
  for (const { ms } of TC_AND_TICKS) {
    const parts = timecodeParts(ms);
    assert.equal(frameFromParts(parts), frameAt(ms));
    assert.equal(scale(ms).x, frameFromParts(parts) * 4);
    assert.equal(scale(ms).text, formatTimecode(parts));
  }
});

test('时间基是每 1001 毫秒 30 帧，而不是按墙上秒进位', () => {
  // 1000ms 按 30/1001 节拍只到第 29 帧；若按墙钟秒进位会得到第 30 帧。
  assert.equal(frameAt(1000), 29);
  assert.equal(card(1000), '00:00:00:29');
  // 第 30 帧恰在 1001ms 处开始，秒字段从帧号拆成 1 秒。
  assert.equal(frameAt(1001), 30);
  assert.deepEqual(timecodeParts(1001), { hours: 0, minutes: 0, seconds: 1, frames: 0 });
});

test('换算单调不减且刻度随帧增长', () => {
  let previousFrame = -1;
  for (let ms = 0; ms <= 60100; ms += 1) {
    const frame = frameAt(ms);
    assert.ok(frame >= previousFrame);
    previousFrame = frame;
    assert.equal(rulerTick(ms), frame * 4);
  }
});

test('共享模块的兼容路径与根模块是同一套换算', async () => {
  const lib = await import('../lib/timecode.js');
  const shared = await import('../shared/timecode.js');
  const root = await import('../timecode.js');
  for (const ms of [0, 34, 1000, 1001, 60059, 60060]) {
    assert.equal(lib.timecodeString(ms), root.timecodeString(ms));
    assert.equal(shared.timecodeString(ms), root.timecodeString(ms));
    assert.deepEqual(lib.timecodeTuple(ms), root.timecodeTuple(ms));
  }
});

test('根门面 index.js 同时导出字幕机与标尺', async () => {
  const entry = await import('../index.js');
  assert.equal(entry.card(34), '00:00:00:01');
  assert.deepEqual(entry.scale(1001), { text: '00:00:01:00', x: 120 });
  assert.deepEqual(entry.cardParts(60060), { hours: 0, minutes: 1, seconds: 0, frames: 0 });
});
