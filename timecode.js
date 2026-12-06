/**
 * mark-cue 统一时间基换算（字幕机与标尺共用的同一套换算）。
 *
 * 时间基：每 1001 毫秒走 30 帧。
 *
 *   总帧号 frame = floor(ms * 30 / 1001)
 *
 * 这里不使用按墙上秒进位的现成时间码库：时、分、秒、帧四个数一律从
 * 总帧号里拆出来（每秒固定 30 帧，不做 NTSC 丢帧）：
 *
 *   frames  = frame % 30
 *   seconds = floor(frame / 30) % 60
 *   minutes = floor(frame / 1800) % 60
 *   hours   = floor(frame / 108000)
 *
 * 片头字幕（caption/card.js）的时间码串与下方标尺（ruler/scale.js）
 * 的刻度都只从本模块取数，因此同一毫秒在两处必然得到同一组四个数字、
 * 同一串时间码；标尺刻度为总帧号 × 4（每帧 4 个刻度）。
 */

/** 时间基节拍长度：1001 毫秒。 */
export const TIMEBASE_MS = 1001;

/** 每个时间基节拍走过的帧数：30 帧 / 1001 毫秒。 */
export const FRAMES_PER_TIMEBASE = 30;

/** 时间码拆秒用的每秒帧数（帧号里的“秒”由帧号拆出）。 */
export const FRAMES_PER_SECOND = 30;

/** 每分钟的帧数：30 × 60 = 1800。 */
export const FRAMES_PER_MINUTE = FRAMES_PER_SECOND * 60;

/** 每小时的帧数：30 × 60 × 60 = 108000。 */
export const FRAMES_PER_HOUR = FRAMES_PER_MINUTE * 60;

/** 标尺上每帧对应的刻度数。 */
export const RULER_TICKS_PER_FRAME = 4;

const pad2 = (value) => String(value).padStart(2, '0');

/**
 * 毫秒 -> 总帧号（从 0 开始）。
 *
 * 使用整数运算语义的 floor：在题目范围内与 BigInt 精确除法结果一致，
 * 且在 1001 的整数倍等边界上不会因浮点误差退到上一帧。
 *
 * @param {number} ms 毫秒
 * @returns {number} 总帧号
 */
export function frameAt(ms) {
  return Math.floor((Number(ms) * FRAMES_PER_TIMEBASE) / TIMEBASE_MS);
}

/** 别名：毫秒 -> 帧号。 */
export const msToFrame = frameAt;
export const totalFramesAt = frameAt;
export const frameNumberAt = frameAt;

/**
 * 总帧号 -> 时、分、秒、帧四个数字。
 *
 * @param {number} frame 总帧号
 * @returns {{hours:number, minutes:number, seconds:number, frames:number}}
 */
export function partsFromFrame(frame) {
  const total = Math.floor(Number(frame));
  return {
    hours: Math.floor(total / FRAMES_PER_HOUR),
    minutes: Math.floor(total / FRAMES_PER_MINUTE) % 60,
    seconds: Math.floor(total / FRAMES_PER_SECOND) % 60,
    frames: total % FRAMES_PER_SECOND,
  };
}

/** 别名：帧号 -> 四个数字。 */
export const frameToTimecode = partsFromFrame;
export const splitFrame = partsFromFrame;

/**
 * 毫秒 -> 时、分、秒、帧四个数字（字幕机改读的四个数）。
 *
 * @example
 * timecodeParts(34)    // { hours: 0, minutes: 0, seconds: 0, frames: 1 }
 * timecodeParts(1001)  // { hours: 0, minutes: 0, seconds: 1, frames: 0 }
 * timecodeParts(60060) // { hours: 0, minutes: 1, seconds: 0, frames: 0 }
 *
 * @param {number} ms 毫秒
 * @returns {{hours:number, minutes:number, seconds:number, frames:number}}
 */
export function timecodeParts(ms) {
  return partsFromFrame(frameAt(ms));
}

/** 别名：毫秒 -> 四个数字对象。 */
export const msToTimecode = timecodeParts;
export const toTimecode = timecodeParts;
export const getTimecode = timecodeParts;
export const timecode = timecodeParts;
export const partsAt = timecodeParts;
export const readFourNumbers = timecodeParts;

/**
 * 毫秒 -> 按 时、分、秒、帧 顺序排列的四元数组 [h, m, s, f]。
 *
 * @param {number} ms 毫秒
 * @returns {[number, number, number, number]}
 */
export function timecodeTuple(ms) {
  const { hours, minutes, seconds, frames } = timecodeParts(ms);
  return [hours, minutes, seconds, frames];
}

/** 别名：四个数字的有序元组。 */
export const fourNumbers = timecodeTuple;
export const hmsf = timecodeTuple;
export const timecodeFour = timecodeTuple;

/**
 * 四个数字 -> 总帧号，保证刻度也是“跟着这四个数字走”。
 *
 * @param {{hours?:number, minutes?:number, seconds?:number, frames?:number}} parts
 * @returns {number} 总帧号
 */
export function frameFromParts({ hours = 0, minutes = 0, seconds = 0, frames = 0 } = {}) {
  return (
    hours * FRAMES_PER_HOUR +
    minutes * FRAMES_PER_MINUTE +
    seconds * FRAMES_PER_SECOND +
    frames
  );
}

/**
 * 把四个数字格式化为 `HH:MM:SS:FF` 时间码串（各段两位，不足补 0）。
 *
 * @param {{hours:number, minutes:number, seconds:number, frames:number}} parts
 * @returns {string}
 */
export function formatTimecode(parts) {
  const { hours, minutes, seconds, frames } = parts;
  return `${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}:${pad2(frames)}`;
}

/** 毫秒 -> `HH:MM:SS:FF` 时间码串。 */
export function timecodeString(ms) {
  return formatTimecode(timecodeParts(ms));
}

/** 别名：毫秒 -> 时间码串。 */
export const toTimecodeText = timecodeString;
export const timecodeText = timecodeString;
export const formatMs = timecodeString;
export const renderTimecode = timecodeString;

/**
 * 毫秒 -> 标尺刻度（总帧号 × 4）。
 *
 * @param {number} ms 毫秒
 * @returns {number} 刻度值
 */
export function rulerTick(ms) {
  return frameAt(ms) * RULER_TICKS_PER_FRAME;
}

/** 别名。 */
export const tickAt = rulerTick;
export const scaleX = rulerTick;
export const rulerX = rulerTick;

/** 由四个数字直接求标尺刻度。 */
export function rulerTickFromParts(parts) {
  return frameFromParts(parts) * RULER_TICKS_PER_FRAME;
}

export default {
  TIMEBASE_MS,
  FRAMES_PER_TIMEBASE,
  FRAMES_PER_SECOND,
  FRAMES_PER_MINUTE,
  FRAMES_PER_HOUR,
  RULER_TICKS_PER_FRAME,
  frameAt,
  msToFrame,
  partsFromFrame,
  frameToTimecode,
  timecodeParts,
  msToTimecode,
  timecodeTuple,
  fourNumbers,
  frameFromParts,
  formatTimecode,
  timecodeString,
  rulerTick,
  rulerTickFromParts,
};
