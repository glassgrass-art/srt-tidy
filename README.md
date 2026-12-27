# SRT Tidy · 离线字幕整理

Sort, renumber, shift and repair overlapping SRT captions in a browser. No install, upload, server or external scripts. Download the source ZIP, extract it and open **index.html** in a modern browser. The built-in sample shows two speakers overlapping.

[中文说明](#中文说明) · [Tests](#tests)

## Choose how to handle dialogue

| Mode | 0–1 seconds | 1–2 seconds | 2–3 seconds |
| --- | --- | --- | --- |
| Source | A | A and B | B |
| Keep | A | Both original cues | B |
| Trim | A | B | B |
| Stack | A | A and B in one cue | B |

**Keep** preserves overlaps by default. **Trim** shortens the previous cue to the next start, discarding its remaining tail. Equal starts are rejected. **Stack** splits at time boundaries so a longer speaker can resume after an interruption. Adjacent identical displays are coalesced. Very short cues can result.

1. Select a UTF-8 SRT file (up to 5 MB, optional BOM) or paste plain SRT.
2. Enter a signed integer offset in milliseconds. Negative starts are clamped to zero. If a whole cue would disappear, export is blocked.
3. Choose an overlap mode. Enable the checkbox only to remove identical text with identical times.
4. Review the preview. Download UTF-8 SRT or basic WebVTT. The output name includes `.tidy`.

Supports comma or dot fractions, multiline text, CRLF and missing numeric indices. Input must separate cues with blank lines. Malformed blocks stop processing. Formatting tags pass through unchanged, so check player-specific markup. WebVTT input, OCR and automatic translation are outside this tool's scope.

## 中文说明

解压后双击 **index.html**。导入 UTF-8 编码的 SRT（支持 BOM）或粘贴内容，预览区自动排序、重新编号。偏移单位为毫秒，填 500 会延后半秒，填 -500 会提前半秒。可勾选删除时间和文字都相同的重复项。

- 保留适合只需平移时间轴的字幕。
- 缩短前句适合修正上一句拖尾。若两句同时开始，请选叠放。
- 按时间叠放适合多人对白或双语。重叠区间会变成同一条多行字幕，较长的句子在另一句结束后继续显示。

检查结果后另存为 SRT 或 WebVTT。用于 [剪映批量草稿](https://github.com/glassgrass-art/jianying-batch-drafts) 时，请选 SRT，将新文件和同名视频放入单独的输入目录，保留原始字幕备份。

## Tests

Run `node --test tidy.test.js` with Node 22+. For a browser check, switch the demo to Stack, verify three cues, download both formats and confirm a malformed input disables Download.

Please report problems with a short synthetic example, browser version and expected timestamps. Keep private subtitles out of public issues. MIT.
