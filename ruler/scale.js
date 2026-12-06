/**
 * 片头下方标尺。
 *
 * 标尺与字幕共用根目录 timecode.js 的同一套换算：
 * - text：与 caption/card.js 完全相同的 `HH:MM:SS:FF` 时间码串；
 * - x：由同一组时、分、秒、帧还原出总帧号，再乘每帧刻度数（4）。
 *
 * 两处不再各算各的帧号，同一毫秒读到的时间码串与刻度永远对齐。
 */

export {
  timecodeParts,
  msToTimecode,
  timecodeTuple,
  frameAt,
  msToFrame,
  frameFromParts,
  formatTimecode,
  timecodeString,
  rulerTick,
  tickAt,
  RULER_TICKS_PER_FRAME,
} from '../timecode.js';

import {
  timecodeParts,
  formatTimecode,
  frameFromParts,
  RULER_TICKS_PER_FRAME,
} from '../timecode.js';

/**
 * 给定毫秒，返回标尺的时间码文字与刻度横坐标。
 *
 * @param {number} ms 毫秒
 * @returns {{text: string, x: number}}
 *   text 为 `HH:MM:SS:FF`；x 为标尺刻度（总帧号 × 4），例如 34 -> x=4
 */
export function scale(ms) {
  const parts = timecodeParts(ms);
  const frame = frameFromParts(parts);
  return {
    text: formatTimecode(parts),
    x: frame * RULER_TICKS_PER_FRAME,
  };
}

/**
 * 标尺在给定毫秒处拆出的同一组四个数字（便于外部直接核对）。
 *
 * @param {number} ms 毫秒
 * @returns {{hours:number, minutes:number, seconds:number, frames:number}}
 */
export function scaleParts(ms) {
  return timecodeParts(ms);
}

export default scale;
