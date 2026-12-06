/**
 * mark-cue 统一入口：字幕机与标尺都从这里（或各自目录）取用同一套换算。
 */

export { card, cardParts, cardTuple, cardTimecode } from './caption/card.js';
export { scale, scaleParts } from './ruler/scale.js';

export * from './timecode.js';

import { card } from './caption/card.js';
import { scale } from './ruler/scale.js';

export default { card, scale };
