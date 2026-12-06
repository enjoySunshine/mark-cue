#!/usr/bin/env node
/**
 * mark-cue 题目给出的完整验收序列。
 *
 * 运行：npm run verify
 * 所有断言通过时进程退出码为 0；否则 node:assert 抛出并以非零码退出。
 *
 * 换算时间基：每 1001 毫秒 30 帧，总帧号 = floor(ms * 30 / 1001)；
 * 时、分、秒、帧从总帧号拆出（每秒 30 帧，不按墙上秒进位）；
 * 标尺刻度 = 总帧号 * 4。
 */

import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

import { card, cardParts } from '../caption/card.js';
import { scale } from '../ruler/scale.js';
import {
  timecodeParts,
  timecodeTuple,
  frameAt,
  formatTimecode,
  rulerTick,
  frameFromParts,
} from '../timecode.js';

/** 题目第一张表：毫秒 -> 时间码串 / 标尺刻度。 */
export const TC_AND_TICKS = [
  { ms: 0, tc: '00:00:00:00', tick: 0 },
  { ms: 33, tc: '00:00:00:00', tick: 0 },
  { ms: 34, tc: '00:00:00:01', tick: 4 },
  { ms: 1000, tc: '00:00:00:29', tick: 116 },
  { ms: 1001, tc: '00:00:01:00', tick: 120 },
  { ms: 2002, tc: '00:00:02:00', tick: 240 },
  { ms: 5005, tc: '00:00:05:00', tick: 600 },
  { ms: 60059, tc: '00:00:59:29', tick: 7196 },
  { ms: 60060, tc: '00:01:00:00', tick: 7200 },
  { ms: 60061, tc: '00:01:00:00', tick: 7200 },
];

/** 题目第二张表：字幕机读出的 时、分、秒、帧 四个数字。 */
export const FOUR_NUMBERS = [
  { ms: 0, parts: [0, 0, 0, 0] },
  { ms: 34, parts: [0, 0, 0, 1] },
  { ms: 1000, parts: [0, 0, 0, 29] },
  { ms: 1001, parts: [0, 0, 1, 0] },
  { ms: 5005, parts: [0, 0, 5, 0] },
  { ms: 60059, parts: [0, 0, 59, 29] },
  { ms: 60060, parts: [0, 1, 0, 0] },
];

export function runAcceptance({ log = console.log } = {}) {
  let checks = 0;

  function check(label, actual, expected) {
    assert.strictEqual(
      actual,
      expected,
      `${label}：期望 ${JSON.stringify(expected)}，实际 ${JSON.stringify(actual)}`,
    );
    checks += 1;
    log(`PASS ${label} -> ${JSON.stringify(actual)}`);
  }

  function checkDeep(label, actual, expected) {
    assert.deepStrictEqual(
      actual,
      expected,
      `${label}：期望 ${JSON.stringify(expected)}，实际 ${JSON.stringify(actual)}`,
    );
    checks += 1;
    log(`PASS ${label} -> ${JSON.stringify(actual)}`);
  }

  // 一、字幕时间码串与标尺刻度逐项对齐题目表格。
  for (const { ms, tc, tick } of TC_AND_TICKS) {
    check(`字幕 card(${ms}) 时间码`, card(ms), tc);

    const ruler = scale(ms);
    check(`标尺 scale(${ms}).text 时间码`, ruler.text, tc);
    check(`标尺 scale(${ms}).x 刻度`, ruler.x, tick);

    // 同一毫秒下，字幕这条串和标尺这条串彼此相同。
    check(`字幕与标尺时间码一致 @${ms}`, ruler.text, card(ms));

    // 刻度必须来自同一套帧号换算（总帧号 × 4）。
    check(`共享换算 rulerTick(${ms})`, rulerTick(ms), tick);
    check(`共享换算 frameAt(${ms})*4`, frameAt(ms) * 4, tick);
  }

  // 二、字幕机改读四个数字：时、分、秒、帧。
  for (const { ms, parts } of FOUR_NUMBERS) {
    checkDeep(`字幕机四元组 @${ms}`, cardTupleSafe(ms), parts);
    checkDeep(`共享 timecodeTuple(${ms})`, timecodeTuple(ms), parts);

    const [hours, minutes, seconds, frames] = parts;
    checkDeep(`字幕机四个数字对象 @${ms}`, cardParts(ms), {
      hours,
      minutes,
      seconds,
      frames,
    });
    checkDeep(`共享 timecodeParts(${ms})`, timecodeParts(ms), {
      hours,
      minutes,
      seconds,
      frames,
    });

    // 四个数字格式化后必须等于该毫秒的时间码串。
    const formatted = formatTimecode({ hours, minutes, seconds, frames });
    check(`四个数字格式化 @${ms}`, formatted, card(ms));

    // 标尺刻度跟着这四个数字走：四数 -> 总帧号 -> ×4。
    check(
      `刻度由四个数字还原 @${ms}`,
      frameFromParts({ hours, minutes, seconds, frames }) * 4,
      scale(ms).x,
    );
  }

  // 三、关键边界：33ms 仍在第 0 帧，34ms 进入第 1 帧；
  // 60060ms 正好落到 00:01:00:00，60061ms 仍停在这一帧。
  check('33ms 帧号', frameAt(33), 0);
  check('34ms 帧号', frameAt(34), 1);
  check('60060ms 帧号', frameAt(60060), 1800);
  check('60061ms 帧号', frameAt(60061), 1800);
  check('片头 60060ms 时间码停在一分钟', card(60060), '00:01:00:00');
  check('片头 60061ms 时间码保持一分钟', card(60061), '00:01:00:00');

  // 四、两个目录确实共用同一套换算：任意抽样毫秒上两路结果同源。
  for (const ms of [1, 32, 33, 34, 35, 999, 1000, 1001, 1002, 4999, 5000, 5005, 59999, 60000, 60059, 60060, 60061, 120000]) {
    assert.deepStrictEqual(cardParts(ms), timecodeParts(ms), `cardParts 与共享换算不一致 @${ms}`);
    assert.strictEqual(scale(ms).text, formatTimecode(timecodeParts(ms)), `scale.text 未走共享换算 @${ms}`);
    assert.strictEqual(scale(ms).x, frameAt(ms) * 4, `scale.x 未走共享帧号 @${ms}`);
    checks += 3;
  }

  log(`\n全部 ${checks} 项验收断言通过。`);
  return checks;
}

function cardTupleSafe(ms) {
  const p = cardParts(ms);
  return [p.hours, p.minutes, p.seconds, p.frames];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    runAcceptance();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
