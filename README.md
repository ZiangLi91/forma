# Forma · 拉丁语学习

**直接使用 · Open the site: <https://ziangli91.github.io/forma/>**

免费、开源的拉丁语网站：练习、阅读、查词。界面有中文、English、中英双语三种，适合 Mac、Windows 和手机。无需注册。

*A free, open-source site for learning Latin: practice, reading and a dictionary, in Chinese, English or both. [English below](#english).*

- **练习**　1,760 多道题：名词变格、动词时态与语气、主动与被动、代词、从句引导词。提交后立即看到讲解和完整变化表。
- **阅读**　20 篇标长音的精读选段，每句都有整句译文、句子结构和语法说明；另有 43 部公版原著，约 179 万词，包括恺撒、西塞罗、维吉尔、笛卡尔、牛顿《原理》全本和拉丁文圣经全本。
- **逐字、逐句**　点一个词，看原形、变化、释义、古典与教会发音、词源和衍生词；切换到逐句，听整句、自己先想、看句子怎么搭起来，再对照整句译文。圣经全本配有和合本与 Douay-Rheims 译文；其他原著约 5.4 万句都有机器翻译，其中最常读的约 5,000 句已由 AI 逐句审校，其余是没有逐句审校的初稿，可能有错，页面会注明。
- **词典**　输入任何变化后的词形、词的开头、英文或中文意思。数据来自 Whitaker's Words 和 Lewis & Short，另有约 1.8 万词的词源来自英文维基词典。
- **复习**　错题连续独立答对两次才移出；收藏的生词按间隔复习。

朗读不依赖设备自带的语音：常用词和精读句子是预先录好的，其余词句由浏览器里的语音引擎（Kokoro，首次使用时下载约 105 MB）按音标合成。

## 本地运行

只想使用的话，打开上面的网址就行。下载后双击 `index.html` 打不开，要在本项目的文件夹里运行（需要 Python 3）：

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

打开 [localhost:8000](http://127.0.0.1:8000/)。`dist/` 是普通静态文件，可以直接部署到任何静态网站托管服务。`main` 分支更新后，GitHub Actions 会先跑测试，再自动发布到上面的网址。

## 数据与隐私

记录只保存在当前浏览器，没有后台、统计脚本或云同步。换设备前请在“进度”页导出备份。1.0 的记录和备份可以继续使用。不认识的记录会原样保留，不影响其他记录。

## 开发

需要 Node.js 22 或更新版本。运行 `npm test`，不用安装依赖。

- `dist/js/exercises.js`　题库、判题、统计和选题；`items.js` 是句子题，`morph.js` 是变化表
- `dist/js/analyze.js`　词形分析；`dictionary.js` 按需载入词典
- `dist/js/readings.js`　精读选段；`roots.js` 是词源；`pronounce.js` 是发音
- `dist/js/pages/`　各个页面
- `tools/`　从原始资料生成 `dist/data/` 的脚本，每个文件开头写有用法
- 修改 `dist/data/` 后，请提高 `dist/sw.js` 里的 `VERSION`

## English

Forma has more than 1,760 questions on noun cases, verb tenses and moods, active and passive, pronouns and clause words; 20 guided passages with translations and sentence structure; 43 works in the public domain, among them the complete Clementine Vulgate and Newton’s Principia; and a dictionary that understands inflected forms. Tap a word for its meaning, forms, pronunciation, origin and English derivatives. Everything runs in the browser and your records stay there.

To run it yourself, serve `dist/` with any static server; opening `index.html` straight from the folder does not work. Run `npm test` with Node.js 22 or later.

## 许可 · Licence

代码、练习和译文采用 [MIT 许可证](LICENSE)。词典和文本各有自己的条款，见 [SOURCES.md](dist/data/SOURCES.md)。

The code, exercises and translations are under the [MIT licence](LICENSE). The dictionaries and texts keep their own terms: see [SOURCES.md](dist/data/SOURCES.md).
