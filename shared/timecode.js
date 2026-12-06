/**
 * 兼容路径：统一换算的规范实现位于仓库根目录 ../timecode.js。
 * 这里仅做再导出，保证 `shared/timecode.js` 与根模块永远是同一套代码。
 */
export * from '../timecode.js';
export { default } from '../timecode.js';
