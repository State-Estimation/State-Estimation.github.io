# State-Estimation

[项目主页](https://state-estimation.github.io/) · [GitHub](https://github.com/State-Estimation) · [English](#english)

四个机器人研究项目、实验影像、交互式几何实验室和十个公开仓库。页面默认使用中文，浏览器会记住语言选择。整个站点可直接由静态服务器提供，无需构建或外部字体。

## 本地预览

在仓库根目录运行以下命令，使用浏览器访问终端显示的站点。直接双击 HTML 文件会限制浏览器读取 JSON。

```sh
python3 -m http.server
```

## 新增视频或图片

使用 Python 3.10 及以上版本。导入视频还需要带有 libx264 的 FFmpeg。将下列示例的输入文件名、标识和说明替换为已审核的内容。

```sh
python3 scripts/add_demo_media.py --type video --track tennis \
  --src input.mp4 --id rally_next \
  --title-zh "连续回合" --title-en "Continuous rally" \
  --caption-zh "同步观察挥拍和底盘移动。" --caption-en "Follow the swing and chassis motion together."

python3 scripts/add_demo_media.py --type figure --track box_folding \
  --src input.png --id tray_next \
  --title-zh "收集托盘" --title-en "Collection tray" \
  --caption-zh "检查纸盒的放置位置。" --caption-en "Inspect the placement of the folded box."
```

脚本会转码为 H.264、yuv420p 和 faststart MP4，提取同名 JPG 封面，或复制 PNG、JPEG、WebP、静态 SVG。文件写入 `media/<track>/`，封面写入其中的 `posters/`。脚本拒绝覆盖已有文件，通过校验后才更新目录。导入前请检查视频画面与声音、图片文字、文件名及元数据。

## 用 JSON 扩展项目

[站点目录](data/demos.json) 是内容来源。已准备好的媒体也可直接放入对应目录，在 `videos` 或 `figures` 中追加记录。每条记录包含唯一的 `id`、相对路径 `src`、双语 `title` 和 `caption`。视频还要有 `poster`。双语字段使用 `{"zh":"中文","en":"English"}`。

1. 复制 `tracks` 中的一个项目，设置新的小写 `id`，并在 `media/` 下创建同名目录。填写双语 `name`、`description`、`summary` 及 `meta` 中定义的 `status` 和 `tags`。
2. 替换 `metrics`、`videos`、`figures`、`findings`、`tables`、`links` 与 `upcomingSlots`。不用的数组保留为 `[]`，至少提供一个视频或一张图。第一项指标用于索引卡。
3. 按需配置 `cover.video`、`chart` 和 `comparison`。删除不使用的可选字段。首页精选通过 `heroReel` 中的 `track` 和 `video` 引用项目与视频标识。项目卡、详情、视频数量和预告随目录自动更新。

## 校验与发布

```sh
python3 -m json.tool data/demos.json > /dev/null
node --check js/app.js
python3 scripts/add_demo_media.py --validate
```

校验检查媒体文件、引用关系、双语字段、公开链接、文本隐私规则及单文件小于 50 MB 的限制。文本校验无法识别图像像素或音轨中的敏感内容。ReAnchor 保持双盲匿名，不添加署名、机构、论文下载或外部链接。

### 本地隐私词表（可选）

在仓库根目录创建 `.privacy-denylist.txt`，使用 UTF-8 编码，每行一个词条。空行和以 `#` 开头的注释会被忽略，匹配不区分大小写。Git 会忽略该文件。也可用 `--denylist` 指定其他本地文件来替代默认词表。请将自定义文件放在仓库外。导入和校验都会使用所选词表。没有词表时，内置的结构检查仍会运行。

```sh
python3 scripts/add_demo_media.py --validate --denylist ../private-terms.txt
```

### 直接发布

用 `add_demo_media.py` 导入媒体或编辑 `data/demos.json`，运行上面的校验命令。检查 `git status`，只暂存并提交已审核的更改。向配置好的 GitHub Pages 发布分支运行 `git push` 后，[项目主页](https://state-estimation.github.io/) 会自动更新。

## English

This static site presents four robotics projects and ten public repositories. Chinese is the default, and the browser remembers the selected language. There is no build step or CDN dependency.

### Preview and import

Run `python3 -m http.server` at the repository root and open the address printed by the server. The page loads the catalog over HTTP.

Use Python 3.10 or later. The two import examples above show all required flags. Replace the sample filenames, identifiers, titles and captions with reviewed material. Set `--track` to an existing track ID. The optional `--id` sets the filename stem and media identifier.

- `--type video` uses FFmpeg with libx264 to create a faststart H.264 MP4 in yuv420p and extract a matching JPG in `posters/`.
- `--type figure` copies a PNG, JPEG, WebP or static SVG.
- Both modes refuse overwrites, validate the result and update [the catalog](data/demos.json). Review filenames, metadata, images, video frames and audio before importing.

### Add a project

Copy an entry in `tracks`. Give it a unique lowercase `id` and matching `media/<track>/` folder. Set the bilingual `name`, `description` and `summary`, then choose a `status` and `tags` from `meta`. Use objects with `zh` and `en` keys for localized text.

Update `metrics`, `videos`, `figures`, `findings`, `tables`, `links` and `upcomingSlots`. Keep unused arrays empty. Include at least one video or figure. Each media record needs an ID, relative `src`, title and caption. Videos require a matching `poster`. The first metric appears on the card.

Remove unused optional fields or configure the cover, chart and comparison. Entries in `heroReel` reference track and video IDs. The directory, project chapters, counts and upcoming slots update from JSON alone.

### Validate and publish

Run the three checks above. The validator checks references, translations, links, file sizes below 50 MB and restricted text. It cannot audit pixels or audio. Keep the anonymous ReAnchor preview free of credits, affiliations, paper downloads and external links.

### Optional local privacy terms

Create `.privacy-denylist.txt` at the repository root with one UTF-8 term per line. Matching ignores case, blank lines and lines starting with `#`. Git ignores this file. Pass `--denylist ../private-terms.txt` to use another local file instead. Keep custom lists outside the repository. Both imports and validation use the selected terms. Structural checks always run, even without a list.

### Publish directly

Import media with `add_demo_media.py` or edit `data/demos.json`. Run `python3 scripts/add_demo_media.py --validate` and the syntax checks above. Review `git status`, stage and commit only approved changes, then run `git push` on the configured Pages branch. GitHub Pages updates the [live site](https://state-estimation.github.io/) automatically.
