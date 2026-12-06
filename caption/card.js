/**
 * 片头字幕机。
 *
 * 不再各自维护毫秒 -> 时间码的换算：时、分、秒、帧四个数字统一由
 * 根目录的 timecode.js 给出，字幕串只是这四个数字的格式化结果。
 * 因此字幕上的时间码与 ruler/scale.js 的标尺刻度始终同源、同值。
 */

export {
  timecodeParts,
  msToTimecode,
  toTimecode,
  timecode,
  timecodeTuple,
  fourNumbers,
  frameAt,
  msToFrame,
  formatTimecode,
  timecodeString,
} from '../timecode.js';

import { timecodeString, timecodeParts, timecodeTuple } from '../timecode.js';

/**
 * 片头字幕在给定毫秒处显示的时间码串 `HH:MM:SS:FF`。
 *
 * @param {number} ms 毫秒
 * @returns {string} 时间码，例如 34 -> "00:00:00:01"
 */
export function card(ms) {
  return timecodeString(ms);
}

/**
 * 字幕机改读的四个数字：{ hours, minutes, seconds, frames }。
 *
 * @param {number} ms 毫秒
 * @returns {{hours:number, minutes:number, seconds:number, frames:number}}
 */
export function cardParts(ms) {
  return timecodeParts(ms);
}

/**
 * 字幕机四个数字的有序形式：[时, 分, 秒, 帧]。
 *
 * @param {number} ms 毫秒
 * @returns {[number, number, number, number]}
 */
export function cardTuple(ms) {
  return timecodeTuple(ms);
}

/** 兼容旧叫法：cardTimecode 即四个数字对象。 */
export const cardTimecode = cardParts;

export default card;
