# mark-cue

片头字幕与下方标尺共用的时间码换算。字幕机（`caption/`）和标尺（`ruler/`）
分成两个目录，但它们接上的是**同一套换算**：时、分、秒、帧四个数字由
`timecode.js` 统一给出，字幕时间码串和标尺刻度都只从这四个数字派生。

## 时间基

每 **1001 毫秒走 30 帧**（`30 / 1001` 帧每毫秒）：

```text
总帧号 frame = floor(ms × 30 / 1001)
```

这里不使用按墙上秒进位的现成时间码库。秒不是墙钟秒，而是从总帧号里拆出来的
（每秒固定 30 帧，不做 NTSC 丢帧）：

```text
帧 frames  = frame % 30
秒 seconds = floor(frame / 30) % 60
分 minutes = floor(frame / (30 × 60)) % 60
时 hours   = floor(frame / (30 × 60 × 60))
时间码     = HH:MM:SS:FF（各段两位补零）
标尺刻度 x = frame × 4（每帧 4 个刻度）
```

## 目录与职责

- [`timecode.js`](timecode.js)：唯一的换算来源。导出 `frameAt(ms)`、
  `timecodeParts(ms)`（返回 `{ hours, minutes, seconds, frames }`）、
  `timecodeTuple(ms)`（返回 `[时, 分, 秒, 帧]`）、`formatTimecode(parts)`、
  `timecodeString(ms)`、`frameFromParts(parts)`、`rulerTick(ms)` 等。
- [`caption/card.js`](caption/card.js)：片头字幕机。`card(ms)` 返回
  `HH:MM:SS:FF` 串；`cardParts(ms)` / `cardTuple(ms)` 返回四个数字。
- [`ruler/scale.js`](ruler/scale.js)：标尺。`scale(ms)` 返回
  `{ text, x }`，`text` 与 `card(ms)` 完全相同，`x` 为标尺刻度。
- [`index.js`](index.js)：同时导出字幕机与标尺的根门面。
- [`lib/timecode.js`](lib/timecode.js)、[`shared/timecode.js`](shared/timecode.js)：
  指向根模块的兼容再导出，保证任何常见引用路径都拿到同一套代码。
- [`test/mark-cue.test.js`](test/mark-cue.test.js)：`node:test` 回归测试。
- [`scripts/verify.js`](scripts/verify.js)：按题目叙述逐项断言的完整验收序列。

## 题目指定结果

| 毫秒 | 时间码 | 标尺刻度 | 字幕机四数字（时,分,秒,帧） |
|---:|---|---:|---|
| 0 | `00:00:00:00` | 0 | `(0, 0, 0, 0)` |
| 33 | `00:00:00:00` | 0 | — |
| 34 | `00:00:00:01` | 4 | `(0, 0, 0, 1)` |
| 1000 | `00:00:00:29` | 116 | `(0, 0, 0, 29)` |
| 1001 | `00:00:01:00` | 120 | `(0, 0, 1, 0)` |
| 2002 | `00:00:02:00` | 240 | — |
| 5005 | `00:00:05:00` | 600 | `(0, 0, 5, 0)` |
| 60059 | `00:00:59:29` | 7196 | `(0, 0, 59, 29)` |
| 60060 | `00:01:00:00` | 7200 | `(0, 1, 0, 0)` |
| 60061 | `00:01:00:00` | 7200 | — |

`60060` 毫秒时总帧号恰好为 `1800 = 1 × 1800`，片头时间码停在
`00:01:00:00`、标尺停在 `7200`；`60061` 毫秒仍在同一帧内，两处读数保持不变。

## 运行验收

```bash
npm test        # node --test：11 组测试
npm run verify  # scripts/verify.js：162 项断言，全部通过时退出码 0
```

## 用法

```js
import { card, cardParts } from './caption/card.js';
import { scale } from './ruler/scale.js';

card(34);            // "00:00:00:01"
cardParts(1001);     // { hours: 0, minutes: 0, seconds: 1, frames: 0 }
scale(1001);         // { text: "00:00:01:00", x: 120 }
scale(60060);        // { text: "00:01:00:00", x: 7200 }
```
